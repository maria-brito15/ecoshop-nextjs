// Pages whose id comes in the query (see demo/src/navigation.ts).
import { appPath } from "@/demo/navigation";
import OrderPage from "./OrderPage";
import ProductPage from "./ProductPage";
import ReceiptPage from "./ReceiptPage";

export default function ById() {
  const [, kind, id = "", receipt] = appPath().split("/");
  if (kind === "products") return <ProductPage id={id} />;
  return receipt ? <ReceiptPage id={id} /> : <OrderPage id={id} />;
}
