# Authentication Module

Responsibilities:
- Teacher registration and login.
- Session lifecycle.
- Server-side authorization.
- Login limit: 10 wrong passwords for one email address in 15 minutes. It does
  not limit one visitor who tries many addresses; that needs a trusted proxy
  that reports the visitor's address.
- Students have no accounts; see classroom codes in the batches module.

Security-sensitive logic belongs on the server.
