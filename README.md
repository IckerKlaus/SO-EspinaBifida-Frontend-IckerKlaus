# Running the Frontend

To run the frontend application locally, follow these steps:

1. Install the project dependencies (only required the first time or when dependencies change):
   ```
   npm install
   ```

2. Start the development server:
   ```
   npm run dev
   ```

The dev server prints the local URL in the terminal (Vite default port is 5173).

API calls use `VITE_BACKEND_URL` and static asset roots use `VITE_API_BASE_URL` when set; otherwise the app defaults to `https://api.espinabifida.sbs`. Copy `.env.example` to `.env.local` if you need to point at another environment.
