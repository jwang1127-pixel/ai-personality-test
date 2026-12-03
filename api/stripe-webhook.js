'use strict';
// Retired together with legacy paid assessment checkout and report endpoints.
// Do not acknowledge unexpected payment events as successfully fulfilled.
// Historical payment records remain in Stripe; no customer data is logged here.
module.exports=function retiredStripeWebhook(req,res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');return res.status(410).json({error:'Legacy paid assessment service retired. Please contact the organizer if you have a payment-related question.'});};
