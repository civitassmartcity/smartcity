DOMAINS = {
    "mobilite": {"label": "Mobilite", "chain": 1337},
    "energie": {"label": "Energie", "chain": 1337},
    "securite": {"label": "Securite", "chain": 1337},
    "environnement": {"label": "Environnement", "chain": 1337},
}

POLICIES = {
    "routine": "Weighted round-robin",
    "sensible": "BFT sensitive quorum f+1",
    "critique": "BFT critical quorum 2f+1",
    "securite": "BFT security quorum 2f+1",
}
