# worker

The render worker: a separate Node.js + FFmpeg service, deployed on Railway with Docker.
It assembles the final ad: presenter clip + B-roll + captions + logo + music + end card,
then uploads the result to Cloudflare R2.

It has its own `package.json` and is not part of the Next.js app.
