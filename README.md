# Edubank Cloud v6

## Firebase sync architecture

Edubank uses Firebase Authentication and Cloud Firestore for account profiles and shared learning data. Account provisioning is performed by the signed-in administrator in the browser using a secondary Firebase Auth app; no Cloud Functions or Cloud Build deployment is required.

- User profile records live in `users/{uid}`.
- Username-to-UID records live in `usernames/{username}`.
- Account profile creation, activation/deactivation, and profile deletion require the authenticated admin profile in `admins/{uid}`.
- Deleting a user removes their Firestore profile and username mapping. Firebase Authentication does not allow an administrator to delete another user's Auth identity from an ordinary client session, so the orphaned Auth identity may remain; without a profile, Edubank rejects its login. This is a limitation of the no-Cloud-Functions approach.
- Shared banks/questions/exams remain in `appData/ndt_state_v6`.

## Deploy Firestore rules

The GitHub Actions workflow `Deploy Edubank Firestore rules` deploys only Firestore rules. It does not deploy Cloud Functions and does not require Cloud Build.

Repository secret required:
- `FIREBASE_SERVICE_ACCOUNT_TRACNGHIEM_21466`: service-account JSON key with permission to deploy Firestore rules to project `tracnghiem-21466`.

## Firebase project

Project ID: `tracnghiem-21466`

Enable Email/Password and Anonymous sign-in providers in Firebase Authentication. The app uses the existing Firebase web configuration in its HTML entry file.
