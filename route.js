export async function POST(request) {
  const { studio } = await request.json();

  const METABASE_URL = process.env.METABASE_URL;
  const METABASE_USER = process.env.METABASE_USER;
  const METABASE_PASSWORD = process.env.METABASE_PASSWORD;
  const DATABASE_ID = parseInt(process.env.DATABASE_ID || "183");

  try {
    // Authenticate
    const authRes = await fetch(`${METABASE_URL}/api/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: METABASE_USER, password: METABASE_PASSWORD }),
    });
    const { id: sessionToken } = await authRes.json();

    // Query
    const studioFilter = studio && studio !== "ALL" ? `AND studio = '${studio}'` : "";
    const query = `
      SELECT
        day_of_week,
        start_time,
        ROUND(AVG(percent_of_capacity_registered) * 100, 1) AS auslastung_prozent,
        COUNT(*) AS anzahl_klassen,
        SUM(num_signed_in) AS aktive_buchungen,
        AVG(capacity) AS kapazitaet
      FROM capacity_report_with_realized_revenue
      WHERE
        class_date >= CURRENT_DATE - INTERVAL 30 DAYS
        AND class_date <= CURRENT_DATE + INTERVAL 1 DAYS
        AND class_status = 'ok'
        ${studioFilter}
      GROUP BY day_of_week, start_time
      ORDER BY day_of_week, start_time
    `;

    const dataRes = await fetch(`${METABASE_URL}/api/dataset`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Metabase-Session": sessionToken,
      },
      body: JSON.stringify({
        database: DATABASE_ID,
        type: "native",
        native: { query },
      }),
    });

    const data = await dataRes.json();

    // Get studios list
    const studiosQuery = `SELECT DISTINCT studio FROM capacity_report_with_realized_revenue WHERE studio IS NOT NULL ORDER BY studio`;
    const studiosRes = await fetch(`${METABASE_URL}/api/dataset`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Metabase-Session": sessionToken,
      },
      body: JSON.stringify({
        database: DATABASE_ID,
        type: "native",
        native: { query: studiosQuery },
      }),
    });
    const studiosData = await studiosRes.json();
    const studios = studiosData.data?.rows?.map((r) => r[0]) || [];

    // Delete session
    await fetch(`${METABASE_URL}/api/session`, {
      method: "DELETE",
      headers: { "X-Metabase-Session": sessionToken },
    });

    return Response.json({ rows: data.data?.rows || [], cols: data.data?.cols || [], studios });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
