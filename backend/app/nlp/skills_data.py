"""
A curated taxonomy of skills/keywords the NLP pipeline looks for in both the
Job Description and each Resume. This acts as the pipeline's domain
dictionary for phrase-matching, layered on top of spaCy tokenisation and
TF-IDF semantic similarity.

Grouped for readability; the matcher flattens this into one lookup set,
so add new terms in the most relevant category.
"""

SKILL_TAXONOMY = {
    "programming_languages": [
        "python", "java", "c++", "c#", "javascript", "typescript", "go", "golang",
        "rust", "ruby", "php", "kotlin", "swift", "scala", "r", "matlab", "sql",
        "bash", "shell scripting", "perl",
    ],
    "web_frontend": [
        "react", "react.js", "angular", "vue", "vue.js", "next.js", "html", "css",
        "sass", "tailwind", "bootstrap", "redux", "webpack", "jquery",
    ],
    "web_backend": [
        "node.js", "express", "django", "flask", "fastapi", "spring", "spring boot",
        "asp.net", "rest api", "restful api", "graphql", "microservices", "grpc",
    ],
    "data_ml": [
        "machine learning", "deep learning", "nlp", "natural language processing",
        "computer vision", "tensorflow", "pytorch", "keras", "scikit-learn",
        "pandas", "numpy", "data analysis", "data visualization", "data science",
        "statistics", "a/b testing", "feature engineering", "llm",
        "large language models", "generative ai", "opencv", "spacy", "nltk",
    ],
    "databases": [
        "mysql", "postgresql", "postgres", "mongodb", "redis", "sqlite",
        "oracle", "cassandra", "elasticsearch", "dynamodb", "firebase",
    ],
    "cloud_devops": [
        "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "terraform",
        "jenkins", "ci/cd", "git", "github", "gitlab", "linux", "ansible",
        "cloudformation", "devops", "nginx",
    ],
    "project_mgmt": [
        "agile", "scrum", "kanban", "jira", "confluence", "product management",
        "stakeholder management", "risk management", "sprint planning",
    ],
    "soft_skills": [
        "communication", "leadership", "teamwork", "problem solving",
        "critical thinking", "time management", "collaboration",
        "adaptability", "mentoring", "presentation skills", "negotiation",
    ],
    "business_analytics": [
        "excel", "power bi", "tableau", "sap", "erp", "crm", "salesforce",
        "financial modeling", "business analysis", "forecasting",
    ],
    "mobile": [
        "android", "ios", "flutter", "react native", "swiftui", "kotlin multiplatform",
    ],
    "testing_qa": [
        "unit testing", "selenium", "cypress", "test automation", "pytest",
        "junit", "manual testing", "qa",
    ],
    "security": [
        "cybersecurity", "penetration testing", "owasp", "encryption",
        "network security", "iam", "oauth", "siem",
    ],
}

# Flattened lookup set, longest phrases first so multi-word skills
# ("machine learning") are matched before their sub-tokens.
ALL_SKILLS = sorted(
    {skill.lower() for group in SKILL_TAXONOMY.values() for skill in group},
    key=len,
    reverse=True,
)

EDUCATION_LEVELS = {
    "phd": 5, "doctorate": 5,
    "master": 4, "master's": 4, "m.tech": 4, "mtech": 4, "msc": 4, "m.sc": 4, "mba": 4,
    "bachelor": 3, "bachelor's": 3, "b.tech": 3, "btech": 3, "bsc": 3, "b.sc": 3, "bca": 3,
    "diploma": 2,
    "high school": 1, "senior secondary": 1,
}
