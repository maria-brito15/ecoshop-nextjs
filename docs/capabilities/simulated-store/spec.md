# SHOP · Simulated store

> Living spec. Source of truth for the expected behavior. Last review: 2027-01-01. ADRs: ADR-0025 · ADR-0017 · ADR-0006

## Goal

Let a person go through a complete purchase of EcoShop's own products: favorites, cart, address, shipping, payment, receipt and order tracking. Orders and stock are real records; money, cards, addresses and documents are made up.

## Actors

Visitor (sees what is for sale) · any signed-in user (buys) · ADMIN (follows and moves all orders).

## Business rules

- **BR-SHOP-01** — For sale = product of the brand with `isStore`. Stock is a whole number, never negative.
- **BR-SHOP-02** — Standard shipping costs R$ 14.90 and is free from R$ 150.00; express costs R$ 29.90.
- **BR-SHOP-03** — Order states: awaiting payment → paid → shipped → delivered. Awaiting payment may also expire; awaiting payment and paid may be canceled.
- **BR-SHOP-04** — Cards can be split in up to 6 installments without interest.
- **BR-SHOP-05** — Up to 5 addresses per person; one is the default.

## Requirements

| ID | Requirement (EARS) | Acceptance |
|---|---|---|
| REQ-SHOP-01 | When someone adds a product to the cart, the system shall accept it only if it belongs to the store brand. | A product of another brand → 409 |
| REQ-SHOP-02 | When the user sets a quantity, the system shall keep it between 1 and 10 and within the stock; 0 removes the item. | More than the stock → 409; 0 → the item is gone |
| REQ-SHOP-03 | The system shall calculate prices, shipping and totals on the server, in cents. | The total sent by the page is only compared; a different one → 409 |
| REQ-SHOP-04 | When the user favorites a product, the system shall keep it once, for any product of the catalog. | Two PUTs → one favorite; DELETE removes it |
| REQ-SHOP-05 | When the user asks for an address, the system shall generate a made-up one and shall ignore any address sent in the request. | The answer has a `00000-` postal code; typed fields are not stored |
| REQ-SHOP-06 | When the user checks out, the system shall create the order, copy prices and address into it, take the stock and empty the cart, all or nothing. | Changing the product price later does not change the order |
| REQ-SHOP-07 | If the same checkout is sent twice, the system shall return the same order. | Two requests with one key → one order |
| REQ-SHOP-08 | If two people buy the last unit at the same time, the system shall sell it once. | One 201 and one 409; stock is 0 |
| REQ-SHOP-09 | When the user pays with Pix or boleto, the system shall generate a code marked as a simulation, and the order shall be paid only when the payment is confirmed. | Order stays awaiting payment until the confirmation |
| REQ-SHOP-10 | When the user pays by card, the system shall accept only the listed test cards, store only brand and last four digits, and never repeat a refused number. | A number outside the list → 400, absent from response and database |
| REQ-SHOP-11 | If a test card is declined, the system shall keep the order awaiting payment so the user can try again. | Declined card, then approved card → paid |
| REQ-SHOP-12 | When the user pays with PayPal, the system shall use a made-up payer account and ask for no credentials. | The payer ends in `.example` |
| REQ-SHOP-13 | When an order is paid, the system shall offer a receipt that says it is a simulation with no fiscal value; before that there is no receipt. | Unpaid → 409; paid → `simulated: true` |
| REQ-SHOP-14 | The system shall move an order only from paid to shipped and from shipped to delivered. | Delivering a paid order → 409 |
| REQ-SHOP-15 | When the user cancels an order that has not shipped, the system shall return the stock and refund an approved payment. | Stock returns once; a shipped order → 409 |
| REQ-SHOP-16 | If an order is not paid in 30 minutes, the system shall expire it and return the stock. | An expired order cannot be paid |
| REQ-SHOP-17 | The system shall require a session on all store routes and shall answer 404 for another person's order or address; an ADMIN can list and move every order. | No cookie → 401; someone else's order → 404 |
| REQ-SHOP-18 | Every store screen shall say that the store is a simulation. | The notice is on cart, checkout, order, receipt and address pages |
| REQ-SHOP-19 | If one person creates or pays orders more than 30 times in a minute, the system shall respond 429. | The 31st attempt → 429 |
| REQ-SHOP-20 | The system shall offer a command that creates only the store brand and its products, without demo users, and that changes nothing when repeated. | Run twice on a database with only the ADMIN → 1 brand, 8 products, 1 user |

## Edge cases

A product deleted after the purchase stays in the order with the name and price of that day. Deleting a user deletes their cart, favorites, addresses and orders, and returns the stock of what had not shipped. Trying a second payment method cancels the code of the first one.

## Interfaces

GET/PUT /api/cart · GET /api/favorites · PUT/DELETE /api/favorites/[id] · GET/POST /api/addresses · PUT/DELETE /api/addresses/[id] · GET/POST /api/orders · GET /api/orders/[id] · POST /api/orders/[id]/payments · POST /api/orders/[id]/simulate · POST /api/orders/[id]/cancel · GET /api/orders/[id]/receipt · pages /cart, /checkout, /orders, /orders/[id], /orders/[id]/receipt, /favorites, /addresses · Orders tab of /dashboard.

## Applicable NFRs

NFR-SEG-04 (deny by default), NFR-CONS-01 (the catalog shows the new stock without waiting for the cache).

## Out of scope

Real payment, real delivery, fiscal documents, coupons, product reviews, returns, a cart without an account.

## Open questions

None.
