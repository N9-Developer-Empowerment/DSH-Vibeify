# DSH Vibeify

**Turn your AI work into a living magazine.**

DSH Vibeify is an open-source, local magazine for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). It gives AI work a visual, content-first home: use DeepSeek, ChatGPT, or both; keep Chat for control; and share only the finished article you choose.

**Vibeify 0.18.2** restores update checks, image search and the ChatGPT-only model picker on [DeepSeek Harness 0.3.0-rc.2](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.2). It keeps [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/news/news261214/) and [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) available in the magazine. Choose **Both** to have DeepSeek lead, send a focused task to Astra when useful, check the result and write the answer. ChatGPT-only users can choose Astra in **Settings → Codex** when their account offers it. [Read the release notes](docs/releases/0.18.2.md) or [upgrade Vibeify](docs/INSTALL.md#deepseek-led-with-openai-support).

[![Watch the real DSH Vibeify welcome edition and finished walkthrough](docs/assets/dsh-vibeify-magazine-social.png)](https://youtu.be/jda4uplWsiI)

[Release 0.18.2](https://github.com/N9-Developer-Empowerment/DSH-Vibeify/releases/tag/v0.18.2) · [Source tag](https://github.com/N9-Developer-Empowerment/DSH-Vibeify/tree/v0.18.2) · [0.18.1 notes and downloads](https://github.com/N9-Developer-Empowerment/DSH-Vibeify/releases/tag/v0.18.1) · [0.18.0 notes and downloads](https://github.com/N9-Developer-Empowerment/DSH-Vibeify/releases/tag/v0.18.0) · [Watch the finished walkthrough](https://youtu.be/jda4uplWsiI) · [See how it works](docs/HOW_IT_WORKS.md) · [Get installation help](docs/FAQ.md) · [Email Vibeify](mailto:info@codingforjustice.org.uk)

The real 2:24 demonstration opens Vibe with content, turns a Chat request into a visual card, uses an explicit Update, then previews one article privately before optional publication. [Watch it on YouTube.](https://youtu.be/jda4uplWsiI)

DSH Vibeify's magazine is **not** a public website. It turns [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)—a local runtime for agents, models, tools, permissions and sessions—into a creator-first streaming experience that *behaves* like a website. Vibe is the visual, content-first home; Chat remains underneath for detailed requests, progress, approvals, Queue, Steer and technical evidence. An optional, deliberately separate share service can publish one reviewed article at a time without exposing the local magazine or requiring the recipient to have DSH, ChatGPT, or DeepSeek.

## The idea: generative AI beyond turn-by-turn chat

Most AI products begin with an empty box. The person writes a prompt, waits for one answer, and repeats. DSH Vibeify begins with something useful to explore and turns Chat work from any thread into one continuous edition. Returning readers open their saved edition, newest stories first. A configured editorial direction takes precedence over the local welcome issue. First-time readers without a direction can still explore local orientation pages without a model call; **Update my magazine** or **Update VIBE now** requests a fresh people-centred issue. **Look & feel** controls the magazine palette, text size and spacing separately from Chat. For an explicit public-content request, each complete verified card can arrive while the rest of the answer is still being made; ordinary final answers join after completion. It generates extra magazine material only when the reader asks for an update.

> **The one sentence to remember:** open Chat and say **“Make a Vibe about…”** when you want a deliberately edited Vibe article or series. That explicit wording tells the active DSH lead to use Vibeify's visual, linked, complete-chunk publishing contract. An ordinary Chat answer may still join Vibe after it finishes, but it is not guaranteed to receive the richer article structure or to stream card by card while the turn is running.

```mermaid
flowchart LR
    OPEN["Open local DSH"] --> WELCOME["Evergreen welcome issue\nwhy · how · try it in Chat"]
    WELCOME --> VIBE["Vibe already contains a visual edition"]
    VIBE --> EXPLORE["Read · watch · save · respond"]
    RADAR["Shared public radar\ntrends · culture · technology"] --> CACHE["Local hidden reserve\nsignals · candidates · ready pages"]
    CACHE --> VIBE
    EXPLORE --> SIGNAL["A Chat request, pull-to-update, or Update click"]
    SIGNAL --> HARNESS["DSH harness\nsessions · tools · models · permissions"]
    HARNESS --> LEAD["Active lead agent\nplans and defines acceptance"]
    LEAD --> INSTANT["Local reserve\nready pages + visual short"]
    LEAD --> WORK["Independent specialist lanes\nquick · culture · media · deep"]
    WORK --> CHECK["Lead verifies each finished lane independently"]
    CHECK --> STREAM["Each closed editorial chunk streams immediately"]
    INSTANT --> VIBE
    STREAM --> VIBE
    STREAM --> STOP["One bounded update completes, then stops"]
    VIBE --> PREVIEW["Share one article\nprivate preview first"]
    PREVIEW -->|"reader presses Publish"| PUBLIC["Public article link\nno DSH account required"]
    EXPLORE -. "open when you want control or detail" .-> CHAT["Chat\nask · queue · steer · approve · inspect"]
    CHAT --> HARNESS
```

The visible surface is website-like, but the machinery underneath is an agent harness:

| Layer | What it does |
| --- | --- |
| **DSH** | Runs sessions, agents, model routes, tools, permissions and approvals on the user's machine. |
| **Vibeify** | Adds the continuous editorial stream, visual presentation, local content buffer and safe route between generated work and the stream. |
| **Vibe** | Presents every thread's completed answers—and complete verified cards from an active public-content request—as one newest-first edition. A hidden local reserve may be prepared while Vibe is in recent use; only Pull to update, Update, a closed public-content card, or a completed Chat answer changes the visible magazine. It is not a separate public site. |
| **Chat** | Lets the user ask directly, queue or steer work, approve protected actions and inspect progress or technical evidence. |
| **Lead agent** | Plans, sets the acceptance bar, validates work and owns the final result. This is Codex in ChatGPT-only mode, or native DeepSeek in DeepSeek-only and DeepSeek-led/OpenAI-support modes. |
| **Workers** | Optionally perform bounded research, coding, analysis or media work; their output is not published merely because they say it is finished. |
| **Optional share service** | Receives one allow-listed, reader-reviewed article only after **Share** is clicked, shows a private preview, and performs a public write only after a second **Publish public link** click. It never receives the Chat prompt, reasoning, session identity, settings, local history, or credentials. |

“Streaming” here means a continuous stream of **complete, formatted content items**, not merely text appearing token by token. The edition is available immediately from local bundled, saved, and ready-reserve material. A deliberate pull or Update click releases ready pages immediately, including a visual short, then uses one foreground batch only when the reserve is short. During an explicit public-content Chat request, the first short verified card arrives before the whole series is researched and each later closed card follows independently; ordinary un-enveloped final answers join after durable completion. Neither route makes an extra AI call. Opening, scrolling, changing settings, or finishing a batch never changes the visible edition by itself.

This is the different paradigm: **Chat is an available control surface, not the whole product.** Each Chat thread remains request-driven and becomes idle after it answers. Vibe is the shared presentation layer across those threads, with an explicit update gesture when the reader wants more.

For a plain-English walkthrough of the two surfaces, instant local reserve, parallel agent lanes, complete-page streaming, stop conditions, provider modes, and privacy boundary, read [How DSH Vibeify works](docs/HOW_IT_WORKS.md).

Choose the provider setup that suits you:

- **DeepSeek only:** native DSH/DeepSeek runs the agent and the provider-neutral Vibe package supplies the experience.
- **ChatGPT only:** a ChatGPT-authenticated Codex agent leads and works without an OpenAI API key.
- **Both (DeepSeek leads, OpenAI supports):** native DeepSeek plans and owns the final answer; an optional GPT-6.3 Astra Codex worker can handle bounded subtasks through ChatGPT sign-in. The lead reviews the worker's result.

The original Codex-led mode remains available as **ChatGPT only** (`--provider chatgpt` for the developer installer). For the new **Both** mode, connect DeepSeek under DSH **Settings → Models** and sign in to Codex with ChatGPT if you want the optional worker. Installation can finish before either account is connected. DeepSeek billing and ChatGPT plan limits remain separate.

The first screen is Vibe itself: a full-screen editorial feed opens with the current welcome issue, followed by a bundled content well and the reader's older saved magazine. No guide, tile, recipe, or prompt must be selected. The welcome issue repeatedly points to one useful next move: open **Chat**, say **“Make a Vibe about…”**, watch the completed visual pages enter Vibe, then preview and share a good one. A new answer made during the current visit arrives above the welcome issue. Older saved pages remain further down rather than being deleted or mistaken for today's front page. **Chat** remains the detailed source view with the conventional DSH conversation and technical controls.

> DSH is a fast-moving developer preview. Vibeify pins the versions it has tested and includes a health check, but you should still expect upstream changes.

## Play inside the article

Ask Chat to **“Make a Vibe with an embedded game, calculator, form or interactive graph.”** Self-contained interactive panels appear within the article. Open a panel to use it while reading; the built-in Mochi Meadow game is visible immediately and starts only when you press its start button.

The article carries the interaction into its private sharing preview and published page when the matching share-service version is deployed. Mochi Meadow uses the same implementation in all three places. Scores and form answers stay in the open panel; they are not saved or included in the shared article. Closing a panel or reloading resets its state. Panels cannot access your magazine, account, external services or local files.

Shared articles keep prose in a readable column while games and interactive panels use the available article width. Lead images preserve their aspect ratio in a bounded, centered frame, and supported media players appear in both preview and publication. One stylesheet and shared sizing and media policies govern both sharing views.

See [interactive article authoring](docs/VIBES.md#embedded-games-and-interactive-articles) and [sharing](docs/SHARING.md). Updating local Vibeify does not deploy the separate public share service.

## Contact

For Vibeify questions, installation help, or responsible reports that should not begin in a public issue, email [info@codingforjustice.org.uk](mailto:info@codingforjustice.org.uk). Do not send passwords, API keys, cookies, OAuth tokens, private prompts, session exports, or unreviewed logs.

## Start here

### I am curious, but not a developer

Think of DSH as a control room for AI agents. DSH Vibeify changes that control room in three important ways:

1. **The product starts with content, not a task form.** Read, scroll, save, watch, listen, or answer an optional question; open Chat only when you want to make or solve something.
2. **Every tile is visual.** A stable locally bundled photograph is available without a model or network wait. Generated magazine pages seek subject-relevant public imagery; if a catalogue photo fails to load, a labelled conceptual illustration is used. Long features can carry several photographic beats, and AI-assisted graphics remain explicitly labelled.
3. **Provider choice is clear.** Choose DeepSeek only, ChatGPT only, or DeepSeek-led work with optional OpenAI support. The lead model is stated for each route.

It does not switch provider mode without telling you, send your images elsewhere, approve emails or other external actions for you, or promise equivalent quality where no Codex verification step is present.

### I want to try it

Check `node --version` before updating. DSH 0.3 requires Node.js 24.22.3 or newer on the 24.x line, or 26.13.1 or later. Node.js 25 is unsupported. Finish any running tasks first.

For the verified Apple-silicon macOS route, [download the installer](https://github.com/N9-Developer-Empowerment/DSH-Vibeify/releases/download/v0.18.2/DSH-Vibeify-Installer-macOS.zip), unzip it, and open **Install DSH Vibeify.command**. It installs or updates DSH and Vibeify, lets you choose DeepSeek only, ChatGPT only, DeepSeek with OpenAI support, or later, runs checks, and opens DSH. It never asks for an API key.

The repository also contains friendly **Windows** and **Linux** preview installers. They use the same public-source, immutable-package, provider-choice, non-billing-check, and do-not-interrupt-active-work contract. They will remain visibly labelled preview until the complete path has passed on real Windows and representative Linux machines; a Mac-only test is not treated as cross-platform evidence. See [Installation](docs/INSTALL.md) for the current downloads and [Installation and help FAQ](docs/FAQ.md) for check-only mode and private, free-chat troubleshooting.

For the developer route, install Git and a supported Node.js version. Stop the existing DSH server before changing the runtime.

```bash
git clone --branch v0.18.2 https://github.com/N9-Developer-Empowerment/DSH-Vibeify.git
cd DSH-Vibeify
./scripts/install-dsh.sh --replace
./scripts/install-vibeify.sh --provider deepseek-codex # DeepSeek leads, optional GPT-6.3 Astra worker
# Or choose deepseek (DeepSeek only), chatgpt (Codex leads), or auto (preserve/detect mode)
./scripts/doctor.sh
dsh --profile web
```

For an existing setup, use `--provider auto` to retain your provider mode. Open a new session to use the updated preset. Existing conversations retain their saved settings.

For screenshots, alternative profiles, DeepSeek credentials, updating, migration, and removal, read the [full installation guide](docs/INSTALL.md). For the product lifecycle before or after installation, see [How it works](docs/HOW_IT_WORKS.md).

## What you get

- **A continuous, website-like local magazine.** Vibe covers the DSH work surface completely and opens directly into one long, responsive edition. There is no catalogue-to-player-to-result transition.
- **A welcome issue that sells the choice again.** Twenty-one visual, reader-facing panels explain the benefits and everyday use of Vibe, Chat, deliberate updates, editorial direction, local learning, imagery, saving, sharing, Queue/Steer, Think/Trajectory, connected apps, DSH, plugins, open source, provider and capability choices, permissions and safe updates. Each panel offers a concrete prompt and a direct route into Chat. The issue is rebuilt from the active plugin rather than cached, so an upgrade cannot reopen with last version's onboarding.
- **A deep, findable local well.** Twenty-four deterministic editorial chunks—text, credited photography and AI-assisted graphics—are available synchronously on a cold visit. Every tile receives one of twelve bundled visuals with varied crop and treatment, later images decode lazily, and up to 160 completed magazine items persist for 30 days. **Find Vibes** searches their titles and article text locally; 96 places inside the same total are protected for completed Chat-made Vibes so editorial refills cannot crowd all of them out.
- **Instant, bounded updates.** Pull down from the top of Vibe—including a two-finger pull on a Mac trackpad—or choose **Update**. Ready pages are released from the hidden reserve synchronously; a local visual short ensures an immediate response even when the reserve is empty. If fewer than four ready pages exist, one bounded foreground batch fills the gap and streams complete pages independently. **Stop update** cancels only that dedicated foreground turn, and a 20-minute ceiling stops a stuck update.
- **A shared radar, private editing.** A transparent GitHub Action publishes a public, content-only trend catalogue every 30 minutes. It contains headlines, links, regions and broad tribe hints—never reader history. Each installation keeps its selected tribes, free-text editor note, interactions, candidates, ready pages and spending ledger in that browser.
- **A deliberately overstocked reserve.** While the browser is open, Vibe was used within 24 hours, background editing is enabled, and the local ready reserve is below target, a separate hidden editor may prepare 6–8 pages. Codex-led mode uses bounded DeepSeek execution with Codex review; native DeepSeek modes keep their distinct no-Codex-verification boundary. The conservative reservation ledger hard-stops at the chosen daily maximum, never above **US $2**.
- **Newest-first, append-only depth.** Fresh chunks join the top of the same edition while storage remains append-only. They never replace earlier material; deeper research becomes a visible editorial follow-up above the earlier page.
- **Direction belongs in settings and Chat.** Automatic preference-questionnaire cards are removed, including legacy cards. Change the mix through VIBE settings or an explicit request. Saves, opens, plays and deliberate skips still inform the local editor; its learning stays on-device and has a one-click reset.
- **One magazine across every real Chat thread.** Vibe passively follows ordinary reader sessions for complete verified `chat-` cards, then reads durable DSH history as the fallback and for un-enveloped final answers. It never reopens or resumes a thread. Internal subagents, the dedicated foreground update and the hidden background editor are never mistaken for reader conversations. Transport envelopes are removed during cache migration; card titles are not repeated in their bodies, and Markdown tables remain structured. Raw prompts, half-written envelopes, worker reports, candidate lists, attachments, reasoning, tool activity, approvals, session identifiers, aborted work and incomplete progress are never copied.
- **No empty wait or hidden work.** Bundled and saved content render in the first local frame. A content-free ledger measures first frame, restore, explicit updates, chunk arrival, and engagement. Simply reading the magazine consumes no model quota.
- **Real photography, labelled generated visuals, and unique public covers.** Six locally bundled photographs and six labelled local AI-assisted SVG compositions provide a zero-wait private fallback; they are not the live editorial catalogue. Generated pages seek verified subject-relevant public imagery; long features may show separately credited photographs. A failed catalogue photo falls back to a labelled conceptual illustration. Each batch considers at least 18 potential images from three or more credible source families, ranks exact subject/entity relevance, informative value, credit clarity, composition, freshness and recent-use diversity, and publishes only the best choices. If exact photography is unavailable, an authorised story-specific generated image is preferred to recycled stock; a unique graphic or typographic treatment is the labelled fallback. The browser accepts reviewed catalogue hosts or a direct first-party image paired with a separate official page on the exact same HTTPS host; arbitrary third-party images stay blocked. It remembers 80 recently used remote image URLs, suppresses referrer data, removes rejected image syntax from article prose, and falls back locally if a remote image fails. Public sharing preserves the selected lead image and its credits through preview, publication and social previews. Typographic fallback covers use one shared design locally and in the public JPEG. Saved local cards—including their visual provenance—age out with the bounded 30-day/160-item magazine cache.
- **Optional image-source plugin.** The separate `dsh-visuals` package is auto-discovered and keeps Vibeify usable when absent. Wikimedia Commons and Openverse work without keys. A standalone image credit linking to a Commons File page is also resolved to its verified image, including credits with the author outside the link; optional Pexels and Pixabay keys are entered under **Settings → Images** and stay in DSH's write-only credential store. Only a short explicit-magazine title is searched—never ordinary Chat copy, prompts, attachments, history or settings—and every accepted result keeps its creator, licence and original source.
- **Useful exits from every panel.** Visual credits stay attached to their images. Every generated panel carries a separate, relevant content destination in the article copy—for example the story, original work, official creator page, paper, video, music or useful service—and Vibe repeats that destination as a compact **Read source** action. Image files and visual-credit pages are never presented as the article link.
- **Review before sharing.** Every finished card has **Preview and share**. It opens the fixed first-party share origin, waits for an exact-origin handshake, and transfers only that card's title, rendered Markdown, selected public images, credits, source link, kind, publication time and appearance enum and—when present—one allow-listed YouTube, Vimeo, Spotify or SoundCloud destination. The preview cannot publish automatically: the reader must inspect it and choose **Publish public link**. A separately deployed public service is required before publication is available. See [Sharing one Vibe article](docs/SHARING.md).
- **Simple manual link sharing.** Copy an existing public link or use your device’s share action, then make the final post yourself. Private Vibe articles retain their separate preview and explicit **Publish public link** step. No social account setup, scheduling or automatic posting. See [Sharing](docs/SHARING.md).
- **Provider-neutral Vibe.** `dsh-vibeify-experience` supplies Vibe without installing a Codex provider, so native DSH/DeepSeek remains in control.
- **Optional governed mode.** `dsh-vibeify` uses ChatGPT-authenticated Codex and deliberately removes OpenAI API-key fallbacks from the child process. In this mode Codex remains the lead.
- **DeepSeek-led OpenAI support.** `dsh-vibeify-deepseek` keeps native DeepSeek as the lead and adds a separate Vibeify preset with an optional one-shot GPT-6.3 Astra worker. DeepSeek reviews the returned evidence and owns the final answer. The original Standard preset remains available.
- **DeepSeek V4.1 Flash 1214 lead.** The Vibeify DeepSeek preset uses the official `deepseek-flash` alias as its main route. Its optional GPT-6.3 Astra worker is available for bounded tasks through ChatGPT sign-in.
- **A route-specific quality gate.** In Codex-led mode, Codex sets acceptance criteria and checks returned DeepSeek evidence. In DeepSeek-led mode, the DeepSeek lead reviews optional Codex-worker results before deciding what to use. A worker's own claim of success is not the acceptance check.
- **Choose your Codex lead.** In ChatGPT-only mode, open **Settings → Codex** to choose the signed-in main model and supported thinking effort. This setting does not change the DeepSeek-led route's GPT-6.3 Astra specialist, which is fixed for that worker.
- **A safe update centre.** Open **Settings → Updates** to check the installed DSH, Vibeify, and bundled Codex agent separately. A newer Codex release is not labelled installable until Vibeify has qualified it. The updater route is platform-aware: macOS opens the verified friendly updater, while Windows and Linux open their clearly labelled preview/help route until real-machine qualification is complete.
- **Clearer live work.** Chat receives useful progress, Queue or Steer controls remain available while the agent is busy, and explicit magazine updates or public-content requests can publish closed, source-checked chunks into Vibe without exposing reasoning or raw worker prose. Vibeify opens the current Think disclosure while work is live, then closes that same disclosure once when the final answer settles; the reader can reopen it without the interface fighting back.
- **Fewer unnecessary prompts.** Local work follows the selected DSH/Codex permissions; protected external actions still require the applicable confirmation route.
- **Connected apps.** In Codex-led mode, installed tools use their normal Codex approval boundaries. The native Codex worker cannot complete protected connected-app requests or ask a person questions; those requests fail closed and return to the lead.
- **Image support.** Images can be uploaded to Codex; sending them to another provider always requires explicit intent.
- **Colour and editorial settings.** In Chat, **VIBE settings** combines colour themes with any mix of 15 broad audience lenses—from Global & curious, Gen Z and Builders & nerds to Culture & arts, parents, sport and local life. It also controls useful surprise, a free-text editor note, background reserve filling, gentle content notes and a clearly denominated **USD/day** DeepSeek maximum. Colour remains presentation-only; editorial settings never change permissions or protected-action approval.

## How bounded workers are reviewed

No route promises lower total cost or identical results on every task. DeepSeek API use and ChatGPT plan use are separate. A worker can add value when a task is bounded, but the lead still has to review its evidence and decide whether to use it.

The Codex-led route may send well-defined execution packets to a DeepSeek worker when:

- the task is self-contained;
- its result can be checked independently;
- the selected model has the right capability; and
- the same acceptance bar can be maintained.

Codex does not simply ask whether the worker says it succeeded. It inspects the actual diff, files, test results, sources, or other task evidence. Passing work is reused; Codex repairs only failed or unverifiable parts instead of pointlessly repeating everything.

In the DeepSeek-led route, DeepSeek chooses whether a bounded task is suitable for the optional GPT-6.3 Astra worker. The worker uses a workspace-write sandbox with Codex automatic permission review. The lead reviews its result; it does not transfer final acceptance to the worker. The two-worker limit is prompt policy, not a hard runtime cap.

Pricing and model availability change. Consult current provider information before estimating costs.

## Experience Shell and VIBEs

The **Vibe home** owns one lean-back magazine, the evergreen welcome issue, saved chunks, completed-Chat projections from every local thread, live complete cards from explicit public-content requests, update controls, and reading position. It is the landing page on every visit; a previous Chat visit is not restored as home. **Chat** reveals the normal DSH conversation, **Trajectory** retains technical work, and **Vibe** returns to the top. On launch the authored welcome issue appears before older saved material; any new page made during that visit is appended normally and rises above it. Completed answers and explicitly published chunks are retained in a bounded 30-day browser-local cache, while deterministic welcome and example pages are rebuilt from the installed plugin and never persisted. Prompts, session ids and working activity are not cached. The uppercase **VIBE settings** control remains separate: colour affects Chat presentation, while editorial direction affects only the next requested magazine update. Neither changes models, permissions, routing, protected-action confirmation, or billing policy. In DeepSeek-only mode, Codex-specific capability and progress controls are omitted. See [Vibe generated-content streaming](docs/CONTENT_STREAMING.md) for the lifecycle, live semantic-card route, local-history fallback, cache, timing, chunking, and worker method.

Select **Chat**, then **VIBE settings** at the bottom-right of the conventional DSH UI to choose a colour palette, a broad editorial direction, and an optional free-text editor note. These settings are stored only in that browser; the direction is passed to the lead only when you next pull to update or choose **Update**. Select the visually highlighted **Vibe · Magazine** session tab to return directly to the newest material.

Daniela Elliott leads the project’s experience design, look and feel, and visual VIBEs. The current palettes are a starting point for a more expressive, user-shaped agent workspace. See [VIBEs](docs/VIBES.md) to add or refine a palette.

## For developers

DSH Vibeify is both a real DSH bundle and a Codex helper plugin:

```text
DSH-Vibeify/
├── .agents/plugins/marketplace.json   # repository Codex marketplace
├── docs/                              # installation, design and security
├── plugins/dsh-vibeify/
│   ├── .codex-plugin/plugin.json      # Codex plugin manifest
│   ├── cordis.patch.yml               # DSH bundle configuration
│   ├── index.js                       # Codex adapter and worker routing
│   ├── codex-capability.js            # lead capability presets
│   ├── codex-settings.js              # live DSH settings integration
│   ├── delegation-contract.js         # worker/acceptance boundary
│   ├── progressive-output.js          # live final-answer delta bridge
│   ├── update-check.js                # fixed-source version and compatibility checks
│   ├── client-src/experience/         # stream shell, playout, cache, timing and catalogue modules
│   ├── preview/                       # isolated visual iteration harness
│   ├── client.js                      # generated DSH browser artifact
│   └── skills/dsh-vibeify/SKILL.md    # Codex operational guidance
├── plugins/dsh-vibeify-experience/    # provider-neutral DSH client package
├── plugins/dsh-visuals/               # optional public-image search and secure key references
├── plugins/dsh-social-desk/           # optional reviewed local social queue and official API adapters
├── services/vibe-share/               # optional account-free public article host
├── shared/vibe-share-contract.js      # allow-list boundary shared by DSH and host
└── scripts/                            # macOS, Windows and Linux installers, migration, doctor and safe support report
```

The bridge currently pins:

- `@deepseek-ai/dsh` `0.3.0-rc.2`
- `@openai/codex` `0.177.4` inside the governed bridge and native worker
- DSH Vibeify `0.18.2`

Before changing authentication, approvals, routing, image transfer, external actions, or provider behavior, read [Architecture](docs/ARCHITECTURE.md), [Security and billing](docs/SECURITY.md), [Contributing](CONTRIBUTING.md), and [AGENTS.md](AGENTS.md).

Run the source checks with:

```bash
./scripts/doctor.sh --source
```

For visual iteration without restarting DSH:

```bash
cd plugins/dsh-vibeify
npm install
npm run build:preview
python3 -m http.server 4173 --directory ../../tmp/vibeify-preview
```

The release workflow also runs the Codex plugin validator, skill validator, package dry-run, isolated DSH composition, and server-start smoke test.

## Install the Codex helper plugin

This optional step teaches Codex how to install and diagnose DSH Vibeify. It does not itself install the DSH runtime bundle.

```bash
codex plugin marketplace add /absolute/path/to/DSH-Vibeify
codex plugin add dsh-vibeify@dsh-vibeify
```

Start a new Codex task after installation so the helper skill is discovered cleanly.

## People

- **Errol Elliott** — agent architecture, integration, and product direction
- **Daniela Elliott** — experience design, look and feel, and visual VIBEs

Contributions are welcome. DSH Vibeify is an independent community project and is not an official DeepSeek or OpenAI product.

## Upstream references

- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
- [DSH plugin packaging](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md)
- [OpenAI Codex plugin documentation](https://learn.chatgpt.com/docs/build-plugins)

Image selection and Commons recovery are documented in [Article images](docs/ARTICLE-IMAGES.md), including the single resolver, cache invalidation and retry rules.

If new sessions fail with a duplicate `subagent` tool after upgrading DSH, see
[the runtime scope repair notes](docs/INSTALL.md#new-session-errors-after-a-runtime-upgrade).
The installer and doctor now check that session and tool services share one runtime scope.
