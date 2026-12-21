# Y Gorwel 3.1

English-language comparative newspaper. Four articles, one on Aotearoa New Zealand, three international. Every article has at least three named distinct sources covering the same story. The initial edition was written from verified source reports. Some sources are primary documents or research analysts rather than news outlets. The cultural supplement is preserved as archival.

Install: unzip into the existing public Gorwel repository root, replacing prior files, including the hidden .github folder. Commit/push. The first edition is included locally and loads immediately. GitHub Pages reads the latest qualifying live.json from the public main branch.

Experimental automation: a GitHub Actions job uses a local open Qwen model, no paid API or keys. Runs twice weekly on standard public-repository runners, subject to GitHub terms. It searches existing permitted feed inputs for groups of 3–4 independent publishers, generates original factual comparison, and asks a second model pass to reject unsuitable articles. It tries alternative eligible groups first; if a region has no new qualifying group, it retains only the old story slots necessary to fill the edition and displays each article's edition date. Not a guarantee of independent factual verification, or fresh coverage on every run. The AI model integration has not been tested on GitHub. The source descriptions are temporary input; only original analysis and links are published. Sources and their terms may change. No source article bodies are published.


**Mac installation:** In the extracted folder, press Command–Shift–period to reveal the hidden .github folder. Select ALL contents (including .github), copy into the existing Gorwel repository and replace matching files. Commit and push via GitHub Desktop. The workflow must appear on GitHub.com under Actions > Update Y Gorwel. The schedule is Monday and Thursday mornings NZ time.

The four included images have source and credit details. New editions attempt to find a suitably licensed source image; no image is displayed if no verified licence is found. The automated GitHub workflow has not yet been verified.
