import assert from 'node:assert/strict';
import {validateOrderInput as f} from '../services/api/order-input.mjs';
assert.equal(f({url:'https://example.com/p',quantity:2}).quantity,2);assert.throws(()=>f({url:'file:///etc/passwd',quantity:1}));