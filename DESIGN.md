# RewangOS UI direction

Modern local worker directory for Solo Raya households. ENERGY 2 / RHYTHM 2 / MOTION 1. Updated from the editorial theme following the request for a more modern UI.

## Reference adaptation

Reference: https://github.com/yusufwardana/green-rewangos (app/globals.css and components/rewang-home.tsx). The supplied deployment did not load in the inspection browser; these choices are established from source, not a claimed live visual comparison.

Mint background #e9f4e9, emerald #087a48, rounded header, oversized two-line title, pavilion hero, and full-width search follow the supplied reference. The mint gradient expresses the selected green identity; button gradients emphasize the search action. Glass is limited to the header. Cards retain solid surfaces for readable operational data. The pavilion image is reused from the user-selected repository, not represented as a verified location photograph. On mobile the artwork and text stack to preserve contrast. Existing real data and navigation remain in place.

## Identity

- Forest green (#163e32) identifies the service; action green (#176448) marks search and contact actions.
- White surfaces and a light green-grey canvas (#f5f7f6) make profiles, forms, and account data easier to compare.
- DM Sans is used throughout: bold, tightly spaced headings for hierarchy and readable regular body text for practical information.
- Gold is limited to existing rating and profile details; red and amber communicate status only.

## Composition

- A compact white header groups account navigation; it wraps into a separate navigation row on phones.
- The green-tinted introduction frames the working search form. Its modest shadow marks the primary entry point.
- Worker comparison cards keep consistent fields, clear daily rates, and green contact actions. Filters collapse to selects when the sidebar no longer fits.
- Dashboard navigation uses white surfaces and green active states; larger labels preserve readability on phones.
- Buttons use modest corners, cards use larger corners, and status labels retain compact pills.
- Icons retain their existing meanings: location, credit balance, search, status, and WhatsApp contact. No invented photography, logo, or testimonial is introduced.
- Motion is limited to interaction feedback and respects reduced-motion preferences.

## Data and behavior

- Directory data and ratings come from Supabase.
- Credit purchase uses Midtrans sandbox; server verification grants credits. Contact unlock and claims use existing RPCs.
- Legal text and printable consent fields retain their content and print rules.
