# Posto Meta Flow Desktop 1.6.0

- Added a return-to-account-selection action on the station selection screen.
- Added self-service editing for offline account name, email, and password without admin role. Current password is required to authorize changes.
- Preserved the offline user internal ID while changing the email key in IndexedDB.
- Kept the Desktop UI compatibility gate for Base44-published bundles.

**Data safety:** installer configuration keeps `deleteAppDataOnUninstall: false` and Electron continues using `%APPDATA%\posto-meta-flow`.
