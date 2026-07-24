"""
Ranking engine.

Combines four independently computed signals into one 0-100 final score:

  1. semantic_score    - TF-IDF vectorisation of the (spaCy-cleaned) job
                          description and resume text, compared with cosine
                          similarity. Captures overall contextual relevance
                          beyond exact keyword overlap.
  2. skill_match_score - overlap between the JD's required skills (extracted
                          from the JD text via the skill taxonomy) and the
                          skills found in the resume.
  3. experience_score  - how the candidate's detected years of experience
                          compares against the job's minimum requirement.
  4. education_score   - candidate's detected education level vs a generic
                          "bachelor's or above" expectation.

Weights are tuned so skill-fit and semantic relevance dominate (this is a
resume screen, not a pure keyword filter), while experience and education
provide a meaningful but secondary adjustment.
"""
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .preprocessing import clean_and_lemmatize
from .extractor import extract_skills
from .skills_data import EDUCATION_LEVELS

WEIGHTS = {
    "semantic": 0.35,
    "skills": 0.40,
    "experience": 0.15,
    "education": 0.10,
}


def semantic_similarity(jd_text: str, resume_text: str) -> float:
    """0-100 cosine similarity between cleaned JD and resume text via TF-IDF."""
    jd_clean = clean_and_lemmatize(jd_text)
    resume_clean = clean_and_lemmatize(resume_text)
    if not jd_clean.strip() or not resume_clean.strip():
        return 0.0

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=5000)
    try:
        tfidf_matrix = vectorizer.fit_transform([jd_clean, resume_clean])
    except ValueError:
        return 0.0
    sim = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
    return round(float(sim) * 100, 2)


def skill_match(required_skills, resume_skills):
    """
    Returns (score_0_100, matched_list, missing_list).
    If the JD has no clearly extracted required skills, fall back to a
    neutral score so the semantic signal carries the ranking instead.
    """
    required = set(required_skills or [])
    have = set(resume_skills or [])
    if not required:
        return 50.0, [], []

    matched = sorted(required & have)
    missing = sorted(required - have)
    score = round(len(matched) / len(required) * 100, 2)
    return score, matched, missing


def experience_match(min_experience: float, candidate_years: float) -> float:
    """
    100 if candidate meets/exceeds requirement. Otherwise scaled down
    proportionally, with a floor so a small gap doesn't zero the score.
    A modest bonus (capped) rewards experience beyond the requirement.
    """
    if min_experience <= 0:
        return 100.0 if candidate_years >= 0 else 50.0
    ratio = candidate_years / min_experience
    if ratio >= 1:
        return round(min(100.0, 90 + ratio * 10), 2)
    return round(max(0.0, ratio * 100), 2)


def education_match(education_level: str) -> float:
    """Score candidate's detected education level against a bachelor's baseline."""
    if not education_level:
        return 40.0  # unknown - neutral-low, not a hard fail
    rank = EDUCATION_LEVELS.get(education_level.lower(), 0)
    baseline = EDUCATION_LEVELS["bachelor"]
    if rank >= baseline:
        return 100.0
    if rank == 0:
        return 40.0
    return round(rank / baseline * 100, 2)


def compute_final_score(jd_text: str, required_skills, resume_text: str,
                         resume_skills, min_experience: float,
                         candidate_years: float, education_level: str):
    """Run the full multi-factor scoring pipeline and return a details dict."""
    sem = semantic_similarity(jd_text, resume_text)
    skl, matched, missing = skill_match(required_skills, resume_skills)
    exp = experience_match(min_experience, candidate_years)
    edu = education_match(education_level)

    final = (
        sem * WEIGHTS["semantic"]
        + skl * WEIGHTS["skills"]
        + exp * WEIGHTS["experience"]
        + edu * WEIGHTS["education"]
    )
    final = round(min(100.0, max(0.0, final)), 2)

    return {
        "final_score": final,
        "semantic_score": sem,
        "skill_match_score": skl,
        "experience_score": exp,
        "education_score": edu,
        "matched_skills": matched,
        "missing_skills": missing,
    }


def derive_status(final_score: float, shortlist_threshold: float, review_threshold: float) -> str:
    if final_score >= shortlist_threshold:
        return "Shortlisted"
    if final_score >= review_threshold:
        return "Under Review"
    return "Rejected"


def extract_required_skills_from_jd(jd_text: str):
    """Reuse the resume skill-extractor to pull required skills out of a JD."""
    return extract_skills(jd_text)
