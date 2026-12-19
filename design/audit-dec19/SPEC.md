# Design audit, 19 Dec 2026 (build 2d428a2)

All screens and sheets were checked by eye, in winter light and dark at 360 px.
Every item below was checked in the screenshots in this folder. The findings are filed as five issues, grouped by kind:

1. Things that look broken (art, flags, taste pad, blank icon, broken words, family tree)
2. Dark theme: things you can't see
3. Icons and controls whose meaning isn't clear
4. Same thing styled different ways
5. Wording and state that contradict themselves

## Checked and not filed
- **Empty recipe, coffee and brew log cards in the long screenshots.** These are a capture artefact: on a real scroll every card draws.
- **Pages render 391 px wide on a 360 px phone.** This comes from the viewport's initial-scale 0.92, which is by design.
- **Edit brew shows "Choose a brewer".** The seeded brew has no brewer saved, so this is correct.
- **Floating nav or sheet bars over mid-page content.** These are an artefact of the full-page capture.
- **The see-through coffee title card.** This is the owner's choice.
