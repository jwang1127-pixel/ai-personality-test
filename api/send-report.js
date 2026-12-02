// Retired public report endpoint; use validated assessment-v2 instead.
module.exports=(req,res)=>{res.setHeader('Cache-Control','no-store');return res.status(410).json({error:'Use the current assessment page'});};
