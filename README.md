# PairUp

PairUp is a Next.js application designed to facilitate the pairing of trainees for collaborative meet-ups. It leverages Firebase for data storage and GenAI for creating personalized email invitations.

## Features

- **Trainee Management**: View and manage trainees from different groups.
- **Automated Pairing**: Randomly pair trainees from 'Group A' with 'Group B'.
- **AI-Powered Invitations**: Generate custom email invitations for each pair using GenAI.
- **Dynamic UI**: A responsive and interactive interface for a seamless user experience.

## Getting Started

First, you'll need to set up your Firebase project and environment variables.

1.  **Firebase Setup**:
    - Create a Firebase project.
    - Enable Firestore.
    - Create a `.env.local` file in the root of the project.
    - Add your Firebase configuration to the `.env.local` file:

    ```
    NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
    NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
    ```

2.  **Run the development server**:

    ```bash
    npm run dev
    # or
    yarn dev
    # or
    pnpm dev
    ```

Open [http://localhost:9002](http://localhost:9002) with your browser to see the result.

You can start by using the "Seed Database" button on the UI to populate Firestore with sample trainee data.
# pairup
