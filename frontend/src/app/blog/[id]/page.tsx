$path = (Resolve-Path -LiteralPath '.\src\app\blog\[id]\page.tsx').Path
$content = [IO.File]::ReadAllText($path)

$oldImport = 'import { useEffect, useState } from "react";'
$oldPage = 'export default function SinglePostPage() {'

if ($content.Contains($oldImport) -and $content.Contains($oldPage)) {
    $content = $content.Replace($oldImport, 'import { Suspense, useEffect, useState } from "react";')
    $content = $content.Replace($oldPage, 'function PostFromRoute() {')

    $wrapper = @'
export default function SinglePostPage() {
  return (
    <Suspense fallback={<BlogFrame><Notice>Loading post…</Notice></BlogFrame>}>
      <PostFromRoute />
    </Suspense>
  );
}
'@

    [IO.File]::WriteAllText($path, $content.TrimEnd() + "`r`n`r`n" + $wrapper + "`r`n")
    npm run build
} else {
    Write-Host 'The file differs from the pasted version. No changes were made.'
}