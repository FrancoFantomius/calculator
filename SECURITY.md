# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 2.0.0   | Yes       |

## Reporting a Vulnerability

Please report security vulnerabilities privately by opening a security
advisory on the repository (GitHub Security Advisories) or by contacting
the maintainer. Do not open a public issue for security reports.

The calculator is a local, offline-capable PWA: it stores settings, history
and memory only in the browser's `localStorage` and does not send user data
to any server. Expressions are evaluated by a custom parser — no `eval` is
used.

## Notes

- This file is updated on each release; the supported version above is
  current for version 2.0.0.
