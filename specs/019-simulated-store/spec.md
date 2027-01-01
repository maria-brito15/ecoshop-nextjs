# Change spec: 019-simulated-store

- **Track:** full (new capability, database, access and scope)
- **Affected capabilities:** SHOP (new), CAT, PROD, CONT, AUTZ
- **Status:** Approved on 2027-01-01 by the owner's request; the decisions below were made by Claude and are listed for the owner's review
- **Author / approver:** Claude / project owner · **Date:** 2027-01-01
- **Depends on:** specs 017 and 018

## Problem

EcoShop shows products but the visit ends there. The owner wants the whole flow of a real e-commerce for products of the EcoShop brand.

## Goal

"Real flow in back end, front end and database, without taking anyone's data, only generating things": payment (Pix, card, PayPal and others), address, quantity, cart, made-up receipts, purchases and favorites.

## Decisions made for the owner to review

1. Other brands stay as catalog: they can be favorited, not bought.
2. Buying needs an account; the cart is kept in the database.
3. Addresses are generated, never typed. Cards are limited to test numbers. This is what makes "without taking anyone's data" true.
4. The buyer moves the simulation forward from the order page (payment confirmed, shipped, delivered); an ADMIN can do it from the panel.
5. Boleto is the fourth payment method.

## Requirements (EARS, one behavior per line)

| ID | Requirement | Acceptance criterion |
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

Also changes: REQ-PROD-08 (an ADMIN sets the stock), and the text of REQ-CONT-05, which now allows purchase only for store products.

## What stays the same

Catalog, filters, product page of other brands, sessions, EcoScan, chat, education, dashboard tabs, and every existing API answer (fields are only added).

## Out of scope

Real payment or delivery, fiscal documents, coupons, reviews, returns, guest cart.

## Open questions

None.
