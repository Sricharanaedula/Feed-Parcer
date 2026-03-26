# FeedParser – Real-Time Content Analyzer

FeedParser is a full-stack web application built with the MEAN stack (MongoDB, Express, Angular, Node.js). It fetches real-time feeds from NewsAPI and Reddit, aggregates them, and provides users with advanced features like Keyword/Category filtering and dynamically calculated Trending Keyword Detection.

## Features
- **User Authentication**: Secure JWT-based login and registration (hashed passwords via bcrypt).
- **Protected Dashboard**: Only authenticated users can access the content analyzer.
- **Data Aggregation**: Syncs top headlines from NewsAPI and hot posts from Reddit (`r/technology`).
- **Advanced Filtering**: Filter specific topics by custom keyword or restrict content by source and category.
- **Trending Keyword Detection**: (Advanced Feature) Dynamically analyzes feed content and calculates the top 10 most frequently used significant words across recent posts.
- **Modern UI**: A dark-mode inspired, aesthetic, and responsive user interface built natively with Angular components, utilizing smooth gradients and glassmorphism.

---

## Folder Structure

```text
feed-parserr/
├── backend/
│   ├── controllers/
│   │   ├── authController.js    # Login/Register logic
│   │   └── feedController.js    # Feed, Filtering, and Sync logic
│   ├── middleware/
│   │   └── auth.js              # JWT Protection
│   ├── models/
│   │   ├── Feed.js              # MongoDB Feed Schema
│   │   └── User.js              # MongoDB User Schema
│   ├── routes/
│   │   ├── authRoutes.js        # Auth API Endpoints
│   │   └── feedRoutes.js        # Feed API Endpoints
│   ├── services/
│   │   └── feedService.js       # External API integrations & Trending Algo
│   ├── .env                     # Secrets & DB config
│   ├── package.json
│   └── server.js                # Express App Entry Point
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── guards/
│   │   │   │   └── auth.guard.ts         # Angular Auth Guard
│   │   │   ├── interceptors/
│   │   │   │   └── auth.interceptor.ts   # Appends JWT Bearer token
│   │   │   ├── pages/
│   │   │   │   ├── dashboard/            # Advanced UI with grids & sidebar
│   │   │   │   ├── login/                # Aesthetic Login UI
│   │   │   │   └── register/             # Aesthetic Register UI
│   │   │   ├── services/
│   │   │   │   ├── auth.service.ts       # Auth state management
│   │   │   │   └── feed.service.ts       # Feed data API caller
│   │   │   ├── app.component.ts          # Root Layout (Nav)
│   │   │   ├── app.config.ts             # Provides HttpClient + Routers
│   │   │   └── app.routes.ts             # Application routing mapping
│   │   ├── index.html
│   │   ├── styles.css                    # Global Resets
│   │   └── main.ts
│   ├── angular.json
│   └── package.json
│
└── README.md
```

---

## Setup Steps

### Prerequisites
- Node.js installed (v18+ recommended)
- MongoDB running locally (default: `mongodb://localhost:27017`) or a MongoDB Atlas URI.
- Angular CLI installed globally (`npm install -g @angular/cli`)

### 1. Backend Setup
1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure Environment Variables:
   - Ensure the `.env` file in the `backend` directory is populated.
   - You **MUST** get a free API key from [NewsAPI](https://newsapi.org/) and place it in the `.env` file:
     ```env
     PORT=5000
     MONGO_URI=mongodb://localhost:27017/feedparser
     JWT_SECRET=supersecretjwtkey_123
     NEWS_API_KEY=your_actual_news_api_key
     ```
4. Start the server:
   ```bash
   node server.js
   # Or using nodemon if installed: nodemon server.js
   ```

### 2. Frontend Setup
1. Open a **new** terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Angular Development Server:
   ```bash
   ng serve
   ```
4. Application is now running!
   - Open your browser to: `http://localhost:4200`
   - The backend runs on: `http://localhost:5000`

### 3. Usage
1. Click **Register** to create a new user account.
2. Sign in with those credentials.
3. Once logged in, you will be redirected to the **Dashboard**.
4. In the Dashboard sidebar, click **"Sync Latest Feeds"** first to rapidly fetch and populate your MongoDB database with live articles from Reddit and NewsAPI.
5. Explore the trending keywords, filter by categories, and read full articles by clicking "Read More".
