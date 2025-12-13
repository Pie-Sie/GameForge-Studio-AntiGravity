import * as appwrite from '../scripts/appwrite-client.js';

async function verifyEntityStats() {
    try {
        console.log('\n🔍 Checking ENTITY_STATS Collection...\n');
        
        const { Query } = await import('appwrite');
        
        // Alle ENTITY_STATS Dokumente abrufen
        const stats = await appwrite.databases.listDocuments(
            'gameforge-db',
            'ENTITY_STATS',
            [Query.limit(100)]
        );
        
        console.log(`✅ ${stats.total} Stat Einträge in ENTITY_STATS:\n`);
        
        if (stats.total === 0) {
            console.log('⚠️  Collection ist leer - Keine Test-Daten gefunden!\n');
            return;
        }
        
        // Gruppiere nach entityId
        const byEntity = new Map<string, any[]>();
        
        for (const stat of stats.documents) {
            const doc = stat as any;
            const entityId = doc.entityId || doc.$id.split('_')[0];
            if (!byEntity.has(entityId)) {
                byEntity.set(entityId, []);
            }
            byEntity.get(entityId)!.push(doc);
        }
        
        // Ausgabe gruppiert
        for (const [entityId, entityStats] of byEntity) {
            console.log(`📦 Entity: ${entityId}`);
            for (const doc of entityStats) {
                console.log(`  - ${doc.statKey}: ${doc.value} (modId: ${doc.modId})`);
            }
            console.log('');
        }
        
        console.log('🎉 ENTITY_STATS Collection Verification abgeschlossen!\n');
        
    } catch (error: any) {
        console.error('❌ Fehler beim Abrufen von ENTITY_STATS:', error.message);
    }
}

verifyEntityStats();
