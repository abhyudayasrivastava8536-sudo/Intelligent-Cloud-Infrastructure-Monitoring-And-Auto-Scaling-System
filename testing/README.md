# Testing & Verification (`testing/`)

Contains controlled load-testing procedures and experiment recording templates. See `testing/load-test.md`.

Inspect the existing testing/README.md
and testing/load-test.md first.

Work ONLY inside testing/.

Create these four files:

1. run-baseline-test.ps1
   - Accept ALB URL as parameter.
   - Check /health.
   - Send 6 requests to /.
   - Run autocannon for 60 seconds.
   - Display latency, requests per second
     and errors.

2. run-baseline-test.sh
   - Provide equivalent functionality
     for Mac/Linux.

3. integration-checklist.md
   - GitHub synchronization.
   - Backend testing.
   - Frontend testing.
   - Mock mode testing.
   - AWS testing.
   - Screenshots and backup video.
   - AWS cleanup.

4. presentation-outline.md
   - Create an 8-slide presentation outline.
   - Include speaking responsibilities
     for all five members.

Do not modify other members' folders.
Do not use fake AWS URLs or credentials.
Do not run AWS load tests.
Keep everything beginner-friendly.
