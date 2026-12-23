# Edubank Cloud v6 — Firebase account sync

This repository contains the Edubank HTML app and its Firebase backend.

## Included
- Firestore real-time account profile sync in `users`.
- Firebase Authentication credentials for teacher/student accounts.
- Callable Cloud Functions for Admin-only create, disable/enable, and delete operations.
- Firestore rules prevent browser-side writes to account profiles and username indexes.
- Passwords are handled by Firebase Authentication and are never stored in Firestore.

## Required one-time GitHub setup
Create a GitHub Actions repository secret named:

`FIREBASE_SERVICE_ACCOUNT_TRACNGHIEM_21466`

Its value must be the JSON key for a Google Cloud service account authorized to deploy Firebase Functions and Firestore Rules to project `tracnghiem-21466`.

Then the workflow deploys automatically when files under `functions/`, `firestore.rules`, or `firebase.json` change. It can also be run manually from Actions.

## Firebase requirements
- Enable Email/Password and Anonymous sign-in in Firebase Authentication.
- Ensure the Admin Firebase Auth user has `admins/{uid}` with `role: "admin"`.
- Cloud Functions deployment may require the Firebase project to use the Blaze billing plan and have the required Google Cloud APIs enabled.

## Important
The HTML app is not fully operational for account CRUD until the Cloud Functions workflow succeeds. Do not remove the existing Admin document. Never put passwords in Firestore or commit service-account JSON keys to this repository.


<!-- Trigger Firebase deployment workflow after credentials wiring fix. -->
