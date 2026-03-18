class OpportunityExtractorService:
    def extract(self, report_data: dict) -> list[dict]:
        return report_data.get("highlighted_opportunities", [])
