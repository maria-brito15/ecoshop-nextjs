// The islands write addresses from the root ("/cart"). This runtime points them to the files of
// the static site, and reads uploaded photos through the in-browser API.
import { useEffect, useState, type ComponentProps } from "react";
import { Fragment, jsx as realJsx, jsxs as realJsxs } from "react/jsx-runtime";
import { BASE, toFile } from "./navigation";

function Photo({ src, ...rest }: ComponentProps<"img">) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let created: string | undefined;
    let active = true;
    void fetch(src!)
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => blob && active && setUrl((created = URL.createObjectURL(blob))));
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [src]);
  return realJsx("img", { ...rest, src: url });
}

type Props = Record<string, unknown>;
type Jsx = typeof realJsx;

const wrap =
  (create: Jsx) =>
  (type: Parameters<Jsx>[0], props: Props, key?: string): ReturnType<Jsx> => {
    if (type === "a" && typeof props.href === "string") return create(type, { ...props, href: toFile(props.href) }, key);
    if (type === "img" && typeof props.src === "string" && props.src.startsWith("/")) {
      if (props.src.startsWith("/data_photos/")) return create(Photo, props, key);
      if (!props.src.startsWith(`${BASE}/`)) return create(type, { ...props, src: BASE + props.src }, key);
    }
    return create(type, props, key);
  };

export { Fragment };
export const jsx = wrap(realJsx);
export const jsxs = wrap(realJsxs as Jsx);
