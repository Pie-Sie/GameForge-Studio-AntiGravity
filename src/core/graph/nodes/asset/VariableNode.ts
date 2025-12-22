
import { NodeBase } from '../../NodeBase';

export class VariableNode extends NodeBase {
    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.addOutput({ id: 'value', name: 'Value', dataType: 'any' });
    }
}
