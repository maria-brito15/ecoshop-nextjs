// What the photo service uses of path.
const basename = (p: string) => p.slice(p.lastIndexOf("/") + 1);
const path = {
  basename,
  extname: (p: string) => /(?<=.)\.[^.]*$/.exec(basename(p))?.[0] ?? "",
};
export default path;
