# Nourish: the Market Stall design (saved)

Nourish currently uses the **aura** look (dark, glowing, shared with Breathe and the other sections). The **Market Stall** design it used from October to December 2026 is still in the app, complete and switchable.

## Switch back in one line
In `frontend/src/rooted/flags.ts`:

```ts
export const NOURISH_SKIN: "aura" | "stall" = "stall";
```

Then run `./scripts/publish-site.sh` and ship as usual. Nothing else needs to change. To return to aura, set it back to `"aura"`.

## What the Market Stall design is
- **Feel:** a bright, hand-lettered farmers' market. Cream paper, dark ink, bold colour blocks. Chosen from three directions after reviewing other cooking sites; it was picked to stand out from the rest of the app on purpose.
- **Colours:** paper `#fff1d0`, card `#fffaf0`, ink `#1c1410`, tomato `#e8472b`, kale `#1f6f4a`, turmeric `#f2b01e`. Each dish also gets one of eight tile colours (turmeric, guava, sky, lilac, kale, tomato, mint, apricot) from `frontend/src/rooted/dishColor.ts`.
- **Type:** Bricolage Grotesque (500, 700, 800) for headings and buttons, Instrument Serif italic for descriptions.
- **Masthead:** a date pill, the headline "What's *cooking?*", then Scan a product, Guide and Plan my week buttons.
- **Navigation:** a dark ink pill floating at the bottom with Plan, Cook, World, Shop and Learn.
- **Recipe tiles:** a full colour block per dish with a drawn overhead bowl (`DishArt.tsx`) standing in for a photo.
- **Tonight tile:** tonight's planned dinner as a large colour tile with the bowl bleeding off the corner.
- **Shopping list:** one ticket stub per dish. A coloured strip on the left reads "FOR" with got/total, a dashed tear line with notches, and the ingredients on cream paper to the right.
- **Recipe page:** a dish-colour band at the top and large numbered steps.
- **Sheets and pop-ups** take the same paper look while Nourish is open, and return to normal when you leave.

## Where it lives
| File | What it holds |
|---|---|
| `frontend/src/pages/Stall.css` | The whole Market Stall look. Scoped to `.stall` and `html[data-skin="stall"]`, so it does nothing unless the switch is on. |
| `frontend/src/pages/NourishAura.css` | The aura look's adjustments for parts first drawn for Market Stall (Tonight tile, ticket stubs, guide). Scoped to `html[data-skin="nourish-aura"]`. |
| `frontend/src/pages/Nourish.tsx` | Chooses the masthead, page class and `data-skin` from `NOURISH_SKIN`. |
| `frontend/src/rooted/flags.ts` | The switch. |
| `frontend/src/rooted/dishColor.ts`, `DishArt.tsx`, `Tonight.tsx` | Dish colours, the drawn bowl and the Tonight tile, used by both looks. |

Both looks share all the same features and data. Only the styling and the top of the page differ.

## History
- Chosen October 2026 (pull request 47), from mock-ups of three directions.
- Replaced by aura as the default in December 2026, to match the rest of the app.
- A test (`frontend/src/test/nourishSkin.test.ts`) checks that both looks stay available.
