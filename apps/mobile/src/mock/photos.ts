import type { Photo } from '@hinami/domain'

/**
 * Placeholder photos (Unsplash). A mix of composed shots and ordinary snapshots, so the
 * pages are checked against the photos people really take. Ratios stand in for "as taken".
 */
const list: ReadonlyArray<
  readonly [key: string, unsplashId: string, w: number, h: number]
> = [
  ['ramen', '1614563637806-1d0e645e0940', 3, 4],
  ['sushi', '1563612116625-3012372fccce', 4, 3],
  ['wine', '1610458034932-dc165f29499e', 3, 4],
  ['sake', '1664711414381-b0768d979223', 3, 4],
  ['cocktail', '1609951651556-5334e2706168', 3, 4],
  ['cake', '1602663491496-73f07481dbea', 1, 1],
  ['bread', '1767065888377-e5ffb4e39645', 4, 3],
  ['coffee', '1759259639356-7c6e74eed1ec', 3, 4],
  ['french', '1514326640560-7d063ef2aed5', 4, 3],
  ['wagashi', '1783192485699-618ba677e671', 1, 1],
  ['izakaya', '1766762462673-85a4dbfff363', 4, 3],
  ['yakitori', '1775379995350-43098b52d8ed', 3, 4],
  ['beer', '1785735011426-d956e6a21f78', 3, 4],
  ['sakeBottle', '1626379907753-406934326e2c', 3, 4],
  ['whisky', '1649640547107-6bf197e3a30f', 3, 4],
  ['onigiri', '1563998956996-5c863bfe0dfd', 4, 3],
  ['cupNoodle', '1684011716934-7f3246083782', 3, 4],
  ['bento', '1709111642708-8c1893dd2c66', 4, 3],
  ['gyudon', '1688431512427-36a359510de2', 3, 4],
  ['homeBreakfast', '1623837543969-a980ab06b71e', 4, 3],
  ['homeDinner', '1614955177711-2540ad25432b', 4, 3],
  ['paperCup', '1566746287471-d88bf58961fd', 3, 4],
  ['latte', '1769775529747-107551aec610', 3, 4],
  ['breadBag', '1750127041639-dcd0abcd5a51', 3, 4],
  ['donut', '1626379801357-537572de4ad6', 1, 1],
  ['deli', '1594955332421-2033cfd867b4', 4, 3],
  ['pizza', '1630466913899-31fb06c6110e', 4, 3],
  ['curry', '1694953593181-6ce423500712', 4, 3],
  ['udon', '1763905145546-60bacfea6c9f', 3, 4],
  ['gyoza', '1588182728399-e8f2df121744', 4, 3],
  ['pasta', '1585672840563-f2af2ced55c9', 3, 4],
  ['fruit', '1771733689250-b4c9c53f5b73', 3, 4],
  ['tea', '1606377695906-236fdfcef767', 3, 4],
  ['wineLabel', '1733248113944-c4f7dc132dac', 3, 4],
  ['menu', '1565962522277-d74f8a1db1c6', 3, 4],
  ['coffee2', '1495474472287-4d71bcdd2085', 4, 3],
  ['coffee3', '1442512595331-e89e73853f31', 3, 4],
  ['cocktail2', '1514362545857-3bc16c4c7d1b', 3, 4],
  ['ramen2', '1557872943-16a5ac26437e', 4, 3],
  ['bread2', '1555507036-ab1f4038808a', 4, 3],
  ['wine2', '1553361371-9b22f78e8b1d', 3, 4],
  ['curry2', '1559847844-5315695dadae', 3, 4],
  ['ramen3', '1569718212165-3a8278d5f624', 3, 4],
  ['laksa', '1617093727343-374698b1b08d', 4, 3],
  ['steak', '1600891964092-4316c288032e', 4, 3],
  ['ramen5', '1591814468924-caf88d1232e1', 3, 4],
  // The camera roll the picker shows: photos not kept in HINAMI, so none of them is a record's.
  ['pickToast', '1525351484163-7529414344d8', 3, 4],
  ['pickCoffee', '1662038271111-5b1c0b4157e8', 3, 4],
  ['pickCurry', '1784955725783-76d170a05619', 4, 3],
  ['pickLaksa', '1768703321790-e09a80a46f2c', 3, 4],
  ['pickGyoza', '1738681336104-608b4e7dc3b0', 4, 3],
  ['pickCocktail', '1762883469122-c15463bbce28', 3, 4],
  ['pickMartini', '1597075687490-8f673c6c17f6', 3, 4],
  ['pickRamen', '1612927601601-6638404737ce', 3, 4],
  ['pickYogurt', '1501959915551-4e8d30928317', 3, 4],
  ['pickCake', '1793386849134-63c127c37639', 3, 4],
  ['pickCake2', '1778394858271-4e5ab6dda381', 1, 1],
  ['pickLatte', '1760163178873-7644a924519e', 3, 4],
  ['pickSteak', '1713742000867-404a4a32dd72', 4, 3],
  ['pickWine', '1709240450554-42021efed4fc', 3, 4],
  ['pickSashimi', '1743653258526-84f0245660c5', 4, 3],
  ['pickKeema', '1792731885088-a12c39a50130', 3, 4],
  ['pickSushi', '1648146298904-d58a8c79e0a7', 4, 3],
  ['pickToast2', '1533089860892-a7c6f0a88666', 4, 3],
]

/** Every placeholder photo by key. */
export const photos: Readonly<Record<string, Photo>> = Object.fromEntries(
  list.map(([key, id, w, h]) => [
    key,
    { id: key, uri: `unsplash:${id}`, width: w * 1000, height: h * 1000 },
  ]),
)

/**
 * Looks up a photo, failing loudly when the mock data names a missing one.
 * @param key - Photo key.
 * @returns The photo.
 */
export function photo(key: string): Photo {
  const p = photos[key]
  if (!p) throw new Error(`unknown mock photo: ${key}`)
  return p
}
