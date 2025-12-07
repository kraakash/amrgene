const mysql = require('mysql2/promise');

const createConnection = () => {
    return mysql.createConnection({
        host: 'db-gene.czmeq4ckgejm.eu-north-1.rds.amazonaws.com',
        user: 'admin',
        password: 'genes_Db_12',
        database: 'amr_gene',
        port: 3306
    });
};

exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
    }

    const path = event.path.replace('/.netlify/functions/api', '');
    const method = event.httpMethod;

    try {
        const db = await createConnection();
        
        if (path === '/genes' && method === 'GET') {
            const [results] = await db.execute('SELECT * FROM AMR_Genes ORDER BY id DESC');
            await db.end();
            return { statusCode: 200, headers, body: JSON.stringify(results) };
        }

        if (path === '/genes' && method === 'POST') {
            const data = JSON.parse(event.body);
            const query = `INSERT INTO AMR_Genes (pathogen, ncbi_accession, amr_gene, drug_class, 
                           family, resistance, mechanism, pubmed_id, source_db, year_reported, 
                           country, date_added, curator, protein_fasta_sequence, rp_reference) 
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?, ?)`;
            
            const [result] = await db.execute(query, [
                data.pathogen, data.ncbi_accession, data.amr_gene, data.drug_class, 
                data.family, data.resistance, data.mechanism, data.pubmed_id, 
                data.source_db, data.year_reported, data.country, data.curator, 
                data.protein_fasta_sequence, data.rp_reference
            ]);
            
            await db.end();
            return { statusCode: 200, headers, body: JSON.stringify({ success: true, id: result.insertId }) };
        }

        if (path.startsWith('/genes/') && method === 'DELETE') {
            const id = path.split('/')[2];
            await db.execute('DELETE FROM AMR_Genes WHERE id = ?', [id]);
            await db.end();
            return { statusCode: 200, headers, body: JSON.stringify({ success: true }) };
        }

        return { statusCode: 404, headers, body: JSON.stringify({ error: 'Not found' }) };
    } catch (error) {
        console.error('Database error:', error);
        return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
    }
};