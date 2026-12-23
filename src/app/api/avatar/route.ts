/**
 * GET /api/avatar?cfg=<urlencoded JSON> — same-origin avatar proxy.
 *
 * The avatar images come from avataaars.io, an external service. Loading them
 * directly from the client means: (1) an extra third-party dependency at
 * runtime, (2) CSP must allow the origin, (3) offline mode loses avatars
 * entirely. Proxying through our own origin fixes all three: the response is
 * same-origin so it is cached by the service worker like any other image,
 * requires no CSP exception, and works offline after first load.
 *
 * Config is validated against a strict allow-list of known enum values before
 * building the upstream URL — arbitrary URL fetching is rejected.
 */
import { NextRequest } from "next/server";

const ENUMS: Record<string, readonly string[]> = {
  avatarStyle: ["Circle", "Transparent"],
  topType: ["NoHair", "Eyepatch", "Hat", "Hijab", "Turban", "WinterHat1", "WinterHat2", "WinterHat3", "WinterHat4",
    "LongHairBigHair", "LongHairBob", "LongHairBun", "LongHairCurly", "LongHairCurvy", "LongHairDreads", "LongHairFrida",
    "LongHairFro", "LongHairFroBand", "LongHairNotTooLong", "LongHairShavedSides", "LongHairMiaWallace",
    "LongHairStraight", "LongHairStraight2", "LongHairStraightStrand",
    "ShortHairDreads01", "ShortHairDreads02", "ShortHairFrizzle", "ShortHairShaggyMullet",
    "ShortHairShortCurly", "ShortHairShortFlat", "ShortHairShortRound", "ShortHairShortWaved",
    "ShortHairSides", "ShortHairTheCaesar", "ShortHairTheCaesarSidePart"],
  accessoriesType: ["Blank", "Kurt", "Prescription01", "Prescription02", "Round", "Sunglasses", "Wayfarers"],
  hairColor: ["Auburn", "Black", "Blonde", "BlondeGolden", "Brown", "BrownDark", "PastelPink", "Blue", "Platinum", "Red", "SilverGray"],
  facialHairType: ["Blank", "BeardMedium", "BeardLight", "BeardMagestic", "MoustacheFancy", "MoustacheMagnum"],
  clotheType: ["BlazerShirt", "BlazerSweater", "CollarSweater", "GraphicShirt", "Hoodie", "Overall", "ShirtCrewNeck", "ShirtScoopNeck", "ShirtVNeck"],
  clotheColor: ["Black", "Blue01", "Blue02", "Blue03", "Gray01", "Gray02", "Heather", "PastelBlue", "PastelGreen", "PastelOrange", "PastelRed", "PastelYellow", "Pink", "Red", "White"],
  eyeType: ["Close", "Cry", "Default", "Dizzy", "EyeRoll", "Happy", "Hearts", "Side", "Squint", "Surprised", "Wink", "WinkWacky"],
  eyebrowType: ["Angry", "AngryNatural", "Default", "DefaultNatural", "FlatNatural", "RaisedExcited", "RaisedExcitedNatural", "SadConcerned", "SadConcernedNatural", "UnibrowNatural", "UpDown", "UpDownNatural"],
  mouthType: ["Concerned", "Default", "Disbelief", "Eating", "Grimace", "Sad", "ScreamOpen", "Serious", "Smile", "Tongue", "Twinkle", "Vomit"],
  skinColor: ["Tanned", "Yellow", "Pale", "Light", "Brown", "DarkBrown", "Black"],
};

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("cfg");
  if (!raw) return new Response("missing cfg", { status: 400 });

  let parsed: Record<string, string>;
  try { parsed = JSON.parse(raw); } catch { return new Response("bad cfg", { status: 400 }); }

  // Validate every key/value against the allow-list
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(parsed)) {
    const allowed = ENUMS[key];
    if (!allowed || typeof value !== "string" || !allowed.includes(value)) continue; // drop unknown
    params.set(key, value);
  }
  if (params.toString().length === 0) return new Response("empty cfg", { status: 400 });
  params.set("avatarStyle", "Circle"); // always circle, consistent with the app

  const upstream = `https://avataaars.io/?${params.toString()}`;
  try {
    const res = await fetch(upstream, { next: { revalidate: 86_400 } }); // cache 24h
    if (!res.ok) return new Response("upstream error", { status: 502 });
    const body = await res.arrayBuffer();
    return new Response(body, {
      headers: {
        "Content-Type": res.headers.get("content-type") ?? "image/png",
        "Cache-Control": "public, max-age=604800, immutable", // 7d client-side
      },
    });
  } catch {
    return new Response("fetch failed", { status: 502 });
  }
}
