// Prints a hash of every drawing, from the library itself. `examples/parity.rs` prints the same list from Rust.
import { drawings, hash } from './drawings';

drawings((name, b) => console.log(`${name} ${b.width}x${b.height} ${hash(b)}`));
