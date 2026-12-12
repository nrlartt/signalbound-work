import { feedGrams, tankLitres, ticket, feedingAt, tankCode } from "./index.mjs";

console.log("feedGrams(10, 4)       =", feedGrams(10, 4));
console.log("tankLitres(100,50,40)  =", tankLitres(100, 50, 40));
console.log("ticket(64, true)       =", ticket(64, true));
console.log("feedingAt(600)         =", feedingAt(600));
console.log("tankCode('reef', 3)    =", tankCode("reef", 3));
