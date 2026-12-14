# Demo prompts (paste into Claude / Cursor after connecting the MCP server)

0. "Reset the demo data."                          -> SeedDemoData
1. "Give me a dashboard of the support desk."       -> GetStats
2. "Which tickets need urgent attention?"           -> GetStats / ListTickets
3. "Assign the double-billing ticket to Priya and add a note that finance is checking."
                                                    -> SearchTickets + AssignTicket + AddComment
4. "A customer ravi@acme.com says the mobile app crashes on launch. Create a high priority ticket."
                                                    -> CreateTicket
5. "Resolve every low-priority ticket and tell me what you changed."
                                                    -> ListTickets + UpdateStatus (multi-step)
