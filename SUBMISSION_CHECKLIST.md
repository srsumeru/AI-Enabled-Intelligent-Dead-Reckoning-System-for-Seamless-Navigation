# Submission checklist — V3.1 Campus Fix

- [ ] Download the repository ZIP in a clean folder and launch using Java 17+.
- [ ] Demonstrate a real RNSIT walking route and driving access rules; explain any snap gap.
- [ ] Show campus access as a permission-dependent routing choice, not physical authorization.
- [ ] Show ordered stops, mapped parking and the public-road exit.
- [ ] Load the shell/map and confirm cached routing works offline on the demonstration device.
- [ ] Check actual Android/iPhone location and motion separately; document unavailable inputs honestly.
- [ ] Explain A* as heuristic graph search and DR as measured step/heading propagation with cutoff limits.
- [ ] Measure physical accuracy independently before quoting error values; do not claim all sensors or a trained AI model.
- [ ] If needed, test Android USB pairing, expiry and explicit disconnection.
- [ ] Test all intended concurrent phones on the actual host; V3 does not have shared group rooms.
- [ ] Rebuild Java after source changes and run all tests. Record results and any device limitations.
- [ ] Keep OpenStreetMap attribution and separate ODbL notices in code, demo and redistribution.
- [ ] Stop Funnel and the local Java host after the activity.
- [ ] Keep the report and presentation aligned with this V3 version rather than the later final prototype.
