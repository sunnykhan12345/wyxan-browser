const PLACEHOLDER_PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; form-action 'none'; base-uri 'none'">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Small Web preview</title>
  </head>
  <body><h1>Your small-web page will appear here</h1><p>This isolated preview does not load scripts or outside resources.</p></body>
</html>`;

export default function PageFrame() {
  return (
    <iframe
      title="Isolated site preview"
      className="min-h-[28rem] w-full rounded-xl border border-[#E7E9ED] bg-white"
      sandbox=""
      srcDoc={PLACEHOLDER_PAGE}
    />
  );
}
