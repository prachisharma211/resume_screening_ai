"""
Core NLP preprocessing pipeline built on spaCy.

Pipeline stages applied to every piece of raw text (job description or
resume body) before it is fed to the scoring engine:

    raw text -> spaCy doc -> tokenisation -> stopword & punctuation removal
             -> lemmatisation -> cleaned token stream (+ NER for names/orgs)

The cleaned token stream is what gets vectorised by TF-IDF in scorer.py,
and the spaCy NER output is reused by extractor.py to pull candidate names.
"""
import re
import logging

import spacy
from spacy.cli import download as spacy_download

logger = logging.getLogger(__name__)

_NLP = None


def get_nlp():
    """Lazily load the spaCy English pipeline (singleton)."""
    global _NLP
    if _NLP is not None:
        return _NLP
    try:
        _NLP = spacy.load("en_core_web_sm")
    except OSError:
        logger.warning("en_core_web_sm not found, attempting download...")
        try:
            spacy_download("en_core_web_sm")
            _NLP = spacy.load("en_core_web_sm")
        except Exception as e:  # pragma: no cover
            logger.error("Falling back to blank spaCy pipeline: %s", e)
            _NLP = spacy.blank("en")
    return _NLP


def clean_and_lemmatize(text: str) -> str:
    """
    Run the spaCy pipeline over `text` and return a cleaned, lemmatised,
    lowercase string with stopwords/punctuation/whitespace tokens removed.
    This is the canonical text representation fed into TF-IDF vectorisation.
    """
    if not text:
        return ""
    nlp = get_nlp()
    doc = nlp(text)

    tokens = []
    for token in doc:
        if token.is_space or token.is_punct or token.like_num:
            continue
        if token.is_stop:
            continue
        lemma = (token.lemma_ or token.text).lower().strip()
        if len(lemma) < 2:
            continue
        tokens.append(lemma)
    return " ".join(tokens)


def extract_entities(text: str):
    """Return spaCy named entities as (text, label) tuples."""
    nlp = get_nlp()
    if len(nlp.pipe_names) == 0:
        return []
    doc = nlp(text)
    return [(ent.text.strip(), ent.label_) for ent in doc.ents]


EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(\+?\d{1,3}[-.\s]?)?(\(?\d{3,4}\)?[-.\s]?)?\d{3}[-.\s]?\d{4,6}")
EXPERIENCE_RE = re.compile(
    r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s*(?:of)?\s*(?:experience|exp)?",
    re.IGNORECASE,
)


def extract_email(text: str):
    m = EMAIL_RE.search(text or "")
    return m.group(0) if m else None


def extract_phone(text: str):
    m = PHONE_RE.search(text or "")
    if not m:
        return None
    candidate = m.group(0).strip()
    digits = re.sub(r"\D", "", candidate)
    if len(digits) < 7:
        return None
    return candidate


def extract_years_experience(text: str) -> float:
    """Find the maximum 'X years experience' style mention in the text."""
    if not text:
        return 0.0
    matches = EXPERIENCE_RE.findall(text)
    values = [float(m) for m in matches if m]
    return max(values) if values else 0.0
