# 🗺️ Project Blueprint: Slop Garden

## 📌 The Core Concept

Slop Garden is a single-stream personal website and digital logbook. The name is a play on the "digital garden" concept, but with a much lower bar for entry—a casual, unpolished plot for throwing literal AI slop code, random ideas, and half-baked projects into the dirt before the inspiration fades.

The site is a low-overhead dumping ground for whatever I feel like sharing. When inspiration strikes, projects get built or blog posts get written using free agentic coding assistants. Once that initial burst of energy runs out, the project or post is done (unless I get inspired to change it later). On rare occasion I might be inspired to build something by hand and share that - who knows.

## 🌎 The "Welcome" Manifesto (Homepage Copy)

Hi, I'm George. I build software for a living. I'm a husband and a dad.

I made this site to host whatever I feel like sharing.

I have limited free time; don't we all. I'm too impatient to build everything from scratch, so I'm leaning into agentic development. My personal projects aren't production systems that users rely on. I don't care that there's slop under the hood that I didn't write or even review.

I'm also cheap. For this site, I use free tier LLMs and infrastructure. That lets me avoid unnecessary stress about subscription fees and runaway costs. When I hit free tier limits, I'm reminded to take a break and do something else. It works, and it didn't cost me anything but time; I'm satisfied.

Contact me at prophetzopu@gmail.com if you want. I don't check the inbox frequently, so apologies in advance if it takes me a while to respond.

## 🛠️ The Grounded Philosophy

- **Riding the Inspiration Wave:** Work on projects when the urge hits, and drop them when it's gone. Use AI to handle the tedious boilerplate instantly so you don't burn through your limited attention span before getting to the fun part.

- **Aggressive Frugality:** Keep software overhead at zero. Treat free enterprise tiers like a public utility. If a hobby project requires a recurring subscription, find a free alternative or walk away.

- **Take What the AI Gives You:** Don't waste time over-engineering the site setup or rewriting what the AI spits out. Just ship it. If it looks bloated under the hood, who cares as long as it works.

## 🧭 Site Structure & Tech Stack

### The Tech Stack

- **Aesthetic:** Good enough, usable, whatever I want.

- **Architecture:** Cheap to host, does what it needs to, don't overthink it. It lives on a free tier somewhere so there is never a monthly bill.

### Core Structure

- **The Log (/log):** A single, chronological dumping ground. Projects, notes, tutorials, random thoughts — all sorted strictly by date. This is the entire site's content; there's nowhere else to look.

- **Search:** A basic search bar at the top so I can find old snippets without scrolling forever. To keep it fast as the log grows large, no databases or servers are allowed—just a dead-simple client-side JavaScript filter that sifts through a lightweight, AI-generated JSON index file of titles and auto-generated tags.

