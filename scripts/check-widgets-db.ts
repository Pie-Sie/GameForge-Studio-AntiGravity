
import { dataService } from '../src/core/data/dataService';

async function checkWidgets() {
    console.log('Checking WIDGETS collection...');
    try {
        const widgets = await dataService.getAll('WIDGETS');
        console.log(`Found ${widgets.length} widgets in DB.`);
        widgets.forEach((w: any) => console.log(`- ${w.name} (${w.category})`));
    } catch (error) {
        console.error('Error fetching widgets:', error);
    }
}

checkWidgets();
