FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    NLTK_DATA=/usr/local/share/nltk_data \
    PORT=7860

WORKDIR /app

RUN useradd -m -u 1000 user

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && python -m spacy download en_core_web_sm \
    && python -m nltk.downloader -d /usr/local/share/nltk_data \
        punkt stopwords wordnet averaged_perceptron_tagger punkt_tab

COPY --chown=user:user api ./api
COPY --chown=user:user features ./features
COPY --chown=user:user models ./models
COPY --chown=user:user nlp ./nlp
COPY --chown=user:user data ./data

RUN chmod -R 775 /app/data

USER user

EXPOSE 7860

CMD ["sh", "-c", "uvicorn api.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
