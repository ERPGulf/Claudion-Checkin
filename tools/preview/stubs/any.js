// Stand-in for native packages: any property, call or element works and does nothing.
const real = new Set(['prototype', 'length', 'name']);
const make = () => new Proxy(function Stub() { return null; }, {
  get: (target, key) => {
    if (key === '__esModule') return true;
    if (typeof key === 'symbol' || key === 'then' || ['$$typeof', 'defaultProps', 'contextType', 'contextTypes', 'getDerivedStateFromProps', 'displayName', 'childContextTypes', 'isReactComponent'].includes(key)) return undefined;
    return real.has(key) ? target[key] : make();
  },
  construct: () => make(),
});
module.exports = make();
