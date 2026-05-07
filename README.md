# UDOM e-Store

**University of Dodoma — Final Year Project Repository**
Academic Year 2025/2026 | Supervisor: Prof. Majuto C. Manyilizu

## Tech Stack
- **Backend:** Django 4.2 + Django REST Framework + JWT Auth
- **Frontend:** React 18 + Vite + Tailwind CSS
- **Database:** PostgreSQL
- **File Storage:** Django Media + Local Storage

## Quick Start

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
cp .env.example .env    # Edit with your DB credentials
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## API Docs
Visit: http://localhost:8000/api/docs/

## Team
- Walter Godliving (T22-03-08661)
- Elias Manjale (T22-03-00709)
- Zainab Miraj (T22-03-08141)
- Abubakary Abdallah (T22-03-09503)
- Paulo Sokoni (T22-03-06352)
