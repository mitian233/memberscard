// Install only the missing methods used by our pinned Vue, Fabric and Reka bundles.
function install(target: object, key: string, value: unknown): void {
  if (!(key in target)) Object.defineProperty(target, key, { value, configurable: true, writable: true });
}
install(window, 'globalThis', window);
install(Object, 'hasOwn', (value: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(value, key));
install(Promise, 'allSettled', (entries: Iterable<unknown>) => Promise.all(Array.from(entries, (entry) =>
  Promise.resolve(entry).then(
    (value) => ({ status: 'fulfilled', value }),
    (reason) => ({ status: 'rejected', reason })
  )
)));
install(Promise.prototype, 'finally', function (this: Promise<unknown>, callback: () => unknown) {
  if (typeof callback !== 'function') return this.then();
  return this.then(
    (value) => Promise.resolve(callback()).then(() => value),
    (reason) => Promise.resolve(callback()).then(() => { throw reason; })
  );
});
install(Array.prototype, 'flatMap', function (this: unknown[], callback: (value: unknown, index: number, array: unknown[]) => unknown, receiver?: unknown) {
  const result: unknown[] = [];
  Array.prototype.forEach.call(this, (value: unknown, index: number) => {
    const mapped = callback.call(receiver, value, index, this);
    if (Array.isArray(mapped)) Array.prototype.forEach.call(mapped, (entry: unknown) => result.push(entry));
    else result.push(mapped);
  });
  return result;
});
install(Array.prototype, 'toReversed', function (this: unknown[]) { return Array.from(this).reverse(); });
install(Array.prototype, 'toSorted', function (this: unknown[], compare?: (x: unknown, y: unknown) => number) { return Array.from(this).sort(compare); });
install(Array.prototype, 'toSpliced', function (this: unknown[], ...args: [number, number, ...unknown[]]) {
  const result = Array.from(this);
  if (args.length === 1) result.splice(args[0]);
  else if (args.length > 1) result.splice(...args);
  return result;
});
install(String.prototype, 'matchAll', function* (this: string, expression: RegExp | string) {
  const input = String(this);
  if (expression instanceof RegExp && !expression.global) throw new TypeError('matchAll requires a global RegExp');
  const pattern = expression instanceof RegExp ? new RegExp(expression.source, expression.flags) : new RegExp(expression, 'g');
  if (expression instanceof RegExp) pattern.lastIndex = expression.lastIndex;
  let match;
  while ((match = pattern.exec(input)) !== null) {
    yield match;
    if (match[0] === '') {
      const point = input.codePointAt(pattern.lastIndex) ?? 0;
      pattern.lastIndex += pattern.unicode && point > 0xffff ? 2 : 1;
    }
  }
});
