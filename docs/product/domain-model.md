# Domain model

## Entities and relations
```mermaid
erDiagram
  USUARIO ||--o| BRAND : "owns (0..1)"
  BRAND ||--o{ PRODUTO : makes
  CATEGORIA ||--o{ PRODUTO : classifies
  PRODUTO ||--o{ PRODUTO_CERTIFICADO : has
  CERTIFICADO ||--o{ PRODUTO_CERTIFICADO : certifies
  USUARIO ||--o{ FAVORITE : keeps
  PRODUTO ||--o{ FAVORITE : "is in"
  USUARIO ||--o{ CART_ITEM : "has in the cart"
  PRODUTO ||--o{ CART_ITEM : "is in"
  USUARIO ||--o{ ADDRESS : "has (made up)"
  USUARIO ||--o{ ORDER : places
  ORDER ||--|{ ORDER_ITEM : contains
  ORDER ||--o{ PAYMENT : "is paid by"
```
Source: `prisma/schema.prisma`. Photos live outside the database (ADR-0011).

## Invariants
| ID | Invariant | Where it is guaranteed today | Gap |
|---|---|---|---|
| INV-01 | A user's email is unique | database (`usuarios_email_key`) | — |
| INV-02 | Category, brand and certificate names are unique | database | — |
| INV-03 | Each brand has exactly one user and each user has at most one brand | database (`marcas_usuario_id_key`) | Does not require the owner to be of type BRAND |
| INV-04 | Product price > 0, 2 decimal places | Zod + `Decimal(10,2)` | Only validated at the edge |
| INV-05 | A category, brand, certificate or user with links cannot be deleted | database (FK `RESTRICT`) | The API returns 500 instead of 409 (D7) |
| INV-06 | ADMIN is not created by public sign-up | Zod (`publicRegistrationSchema`) | — |
| INV-07 | The password is never exposed | — (since patch 0001 through the `PUBLIC_USER_FIELDS` projection) | Test: REQ-AUTH-07 |
| INV-08 | Stock is never negative; a cart quantity is 1 to 10 | database (`CHECK`) and the conditional update of the checkout | — |
| INV-09 | One checkout makes one order | database (`orders_user_id_checkout_key_key`) | — |
| INV-10 | No card number is stored, only brand and last four digits of a test card | `lib/store/test-cards.ts` and the payment route | Test: REQ-SHOP-10 |

## Life cycles
- **User:** created (sign-up or admin) → active → deleted by an ADMIN. *(Future: BRAND pending approval → approved.)*
- **Product:** created by the ADMIN → edited → deleted. Independent photos.
- **Order:** awaiting payment → paid → shipped → delivered. Awaiting payment → expired (30 min). Awaiting payment or paid → canceled.
