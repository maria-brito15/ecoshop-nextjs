# EcoShop — product vision

> Source: original README (intent), the code and Arthur's answers on 2026-11-10. Where there is doubt, it is marked as an **open question**.

## What it is
A **storefront of sustainable products** with educational tools: the visitor browses the catalog, learns about each product's certifications and uses the AI to find out how to dispose of a waste item correctly (EcoScan) and to ask questions (chat). Administrators maintain the catalog.

**Since 2027-01-01 (owner's decision, ADR-0025)** it also has a complete store for the products of its own brand, EcoShop: favorites, cart, address, shipping, payment, receipt and tracking. Orders and stock are real records; **money, cards, addresses and receipts are simulated**. The other brands stay as catalog. This replaces the decision of 2026-11-10 ("not an e-commerce").

**Out of scope:** charging or delivering anything for real, fiscal documents, and asking for anyone's real card or address.

## Problem
People want to consume and dispose with less environmental impact, but do not know which products are trustworthy (certifications) or how to dispose of each material.

## Audience and roles
| Role | Who | Can |
|---|---|---|
| Visitor | Anyone | See the catalog, product, education, about; sign up; sign in |
| CUSTOMER | Registered user | Besides the visitor: EcoScan, AI chat, see/edit their own profile, favorites, simulated purchases |
| BRAND | Represents a brand | **Being defined.** Can be chosen at sign-up **subject to approval by an ADMIN** (not implemented yet: today sign-up creates BRAND directly). What BRAND can do beyond CUSTOMER: open question |
| ADMIN | The EcoShop team | Everything, including managing products, categories, brands, certificates, photos, users and simulated orders |

## Capabilities
See `docs/capabilities/README.md`.

## Open questions
1. What can a BRAND user do? (manage their own products? only be displayed?)
2. Real source for the home page metrics and the per-product "impact" (illustrative today; the owner wants real sources).
3. Which materials the Azure Custom Vision model recognizes (few tags today, undocumented).
4. Should the Education content be editable by the admin or stay in the code?
