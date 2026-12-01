import { L, LTags, setLanguage } from './i18n.js'

const dynamicKey = 'Not extracted: variable'
const count = 2

// No top-level `await`: the extractor (v2.3.2) cannot parse it in `.js` files.
setLanguage(process.argv[2]).then(() => {
  console.log(L('Hello world'))
  console.log(L('Hello {name}!', { name: 'Ana' }))
  console.log(L('{0} of {1} files', [3, 10]))
  console.log(L('Read {a_}the FAQ{_a}.', { ...LTags('a'), a_: '<a href="/faq">' }))
  console.log(L('Are you sure?'))
  console.log(L('Logout'))
  console.log(L(`${count} new messages`))
  console.log(L(dynamicKey))
})
