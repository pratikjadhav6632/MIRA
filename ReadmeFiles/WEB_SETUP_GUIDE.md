# Web Project Setup Guide (MIRA)

Follow these exact steps in your terminal to bootstrap the Next.js web application for MIRA with all the necessary dependencies from our selected tech stack.

## 1. Initialize the Next.js Project
Open your terminal in the `MIRA` folder and run this command to create a new Next.js app called `web`. It will automatically configure TypeScript, Tailwind CSS, and the App Router.

```bash
npx create-next-app@latest web --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
```
*(When prompted, you can just press Enter to accept the defaults).*

## 2. Navigate into the Project
Move into the newly created `web` directory:
```bash
cd web
```

## 3. Initialize Shadcn UI
We are using Shadcn UI for beautiful, accessible components. Run this command to initialize it in your project:
```bash
npx shadcn@latest init -d
```
*(The `-d` flag accepts the default styling which is perfect to start with).*

## 4. Install Core Dependencies
Now, install the essential libraries for State Management (Zustand & React Query), Database/Auth (Supabase), and Icons (Lucide):
```bash
npm install zustand @tanstack/react-query @supabase/supabase-js lucide-react
```

## 5. Install Voice & Audio Dependencies
To prepare for the real-time voice agent integration, install the LiveKit React SDK:
```bash
npm install @livekit/components-react livekit-client
```

## 6. Set up Environment Variables
Create a file named `.env.local` in the root of your `web` folder. You will eventually fill this with your Supabase and LiveKit keys.
```bash
touch .env.local
```

Inside `.env.local`, add the following placeholders:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

NEXT_PUBLIC_LIVEKIT_URL=your_livekit_url
```

## 7. Start the Development Server
You are now ready to start building! Run the dev server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see your new web project running.
