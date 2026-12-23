FROM python:3.11-slim

# Install gcc (C labs) and JDK headless (Java labs)
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libc6-dev default-jdk-headless \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend and frontend source
COPY backend ./backend
COPY frontend ./frontend

# Use PORT env var provided by Render / Railway / HF Spaces (defaults to 8000)
ENV PORT=8000
EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
