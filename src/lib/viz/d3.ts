// d3's package.json declares `sideEffects: false`, so bundlers may drop its
// re-export of d3-transition -- which only patches selection.prototype.transition
// and exports nothing the charts name. Importing it directly keeps the patch.
import "d3-transition";

export * from "d3";
