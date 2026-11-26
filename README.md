# NoticeLens AI
**Live Website:** [https://noticelens-ai.onrender.com](https://noticelens-ai.onrender.com)
A college notice intelligence web app. Upload a college notice as a PDF or image, extract its text, ask xAI Grok to structure the information, and save it to MongoDB.

## Features in this starter
- Student / Faculty role selector (demo UI, not authentication)
- PDF and image upload
- PDF text extraction and OCR for images
- Grok-powered notice analysis (summary, dates, eligibility, documents, fee, location, action items)
- MongoDB notice library
- Ask questions about a saved notice
- Student relevance check
- Shared-date overlap review
- Deadline overview

## Requirements
- Node.js 18+ (20+ recommended)
- xAI API key
- MongoDB Atlas connection string (optional for first UI/API test; required for saved history, Ask Your Notice, relevance and date-overlap features)

## Setup
1. Extract this folder.
2. Open it in VS Code.
3. Open Terminal in the project folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Copy `.env.example` to `.env`.
6. Add your xAI API key and MongoDB URI to `.env`.
7. Start the app:

   ```bash
   npm run dev
   ```

8. Open [https://noticelens-ai.onrender.com](https://noticelens-ai.onrender.com)

## Environment variables
- `PORT`: local server port (default 3000)
- `XAI_API_KEY`: xAI API key. Keep private; never put it in frontend code.
- `XAI_MODEL`: model available to your xAI account. The sample default is `grok-4.7`; change it to a model shown in your xAI console if needed.
- `MONGODB_URI`: MongoDB Atlas connection string.

## MongoDB Atlas
Create a cluster, create a database user, allow your development IP in Network Access, and copy the Node.js connection string from the Connect dialog. Put it in `.env` as `MONGODB_URI`. Do not commit `.env`.

## Security and production notes
This is a learning / college-project starter, not a production-ready campus platform. The role selector is only a UI demo; it does not authenticate users or enforce permissions. Before public deployment, add real authentication, role-based authorization, rate limiting, request-size controls, file malware scanning, privacy/retention rules, and secure admin review. Do not upload private student data or confidential notices without permission.

AI extraction can make mistakes. Verify dates, eligibility, fees and requirements against the original official notice. Shared dates are flagged for review; they are not automatically confirmed conflicts.

## API routes
- `GET /api/health`
- `POST /api/notices/analyze` (multipart field: `notice`)
- `GET /api/notices`
- `POST /api/notices/:id/ask`
- `POST /api/notices/:id/relevance`
- `GET /api/notices/conflicts`

## License
Choose a license before publishing your repository. Check the terms of any third-party code or assets you add.
