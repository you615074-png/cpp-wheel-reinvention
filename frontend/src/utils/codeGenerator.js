export const generateCppCode = (nodes, edges) => {
    // 1. Find Start Node
    const startNode = nodes.find(n => n.type === 'start');
    if (!startNode) return "// Error: No Start Block found";

    // 2. Sort nodes by execution order (following edges)
    // Simple approach: Start -> Next -> Next
    // We assume a linear chain for this MVP

    let codeLines = [];
    let currentNodeId = startNode.id;

    // Determine Container Type
    const containerType = startNode.data.containerType || 'vector';

    // Header
    codeLines.push('#include <iostream>');
    if (containerType === 'list') {
        codeLines.push('#include "viz_list.hpp"');
    } else if (containerType === 'set') {
        codeLines.push('#include "viz_tree.hpp"');
    } else if (containerType === 'smart_ptr') {
        codeLines.push('#include "viz_smart_ptr.hpp"');
    } else if (containerType === 'hashmap') {
        codeLines.push('#include "viz_hashmap.hpp"');
    } else {
        codeLines.push('#include "viz_vector.hpp"');
    }
    codeLines.push('');
    codeLines.push('int main() {');

    if (containerType === 'list') {
        codeLines.push('    VizList<int> v;');
        codeLines.push('    std::cout << "--- Visual Linked List Start ---" << std::endl;');
    } else if (containerType === 'set') {
        codeLines.push('    VizTree<int> v;');
        codeLines.push('    std::cout << "--- Visual Binary Tree (Set) Start ---" << std::endl;');
    } else if (containerType === 'smart_ptr') {
        codeLines.push('    std::cout << "--- Visual Smart Pointers Start ---" << std::endl;');
        // No predefined container 'v' for smart pointers
    } else if (containerType === 'hashmap') {
        codeLines.push('    VizHashMap<int, int> v(5); // 5 buckets to force collisions');
        codeLines.push('    std::cout << "--- Visual HashMap Start ---" << std::endl;');
    } else {
        codeLines.push('    VizVector<int> v;');
        codeLines.push('    std::cout << "--- Visual Vector Start ---" << std::endl;');
    }
    codeLines.push('');

    // Traverse
    let steps = 0;
    const MAX_STEPS = 100; // Loop protection
    let hasEnd = false;

    while (currentNodeId && steps < MAX_STEPS) {
        // Find edge starting from current
        const edge = edges.find(e => e.source === currentNodeId);
        if (!edge) break; // End of chain

        const nextNode = nodes.find(n => n.id === edge.target);
        if (!nextNode) break;

        if (nextNode.type === 'end') {
            hasEnd = true;
            break;
        }

        // Generate code for this node
        if (nextNode.type === 'operation') {
            const op = nextNode.data.operation; // 'push_back', 'pop_back'
            const rawVal = nextNode.data.value;
            // Default to 0 if empty or undefined
            const val = (rawVal === '' || rawVal === undefined || isNaN(rawVal)) ? 0 : rawVal;

            if (containerType === 'smart_ptr') {
                const action = nextNode.data.sp_action || 'create';
                const varName = nextNode.data.sp_var || 'p1';
                const spVal = nextNode.data.sp_val || 10;
                const target = nextNode.data.sp_target || 'p1';

                if (action === 'create') {
                    codeLines.push(`    std::cout << "Creating ${varName} (new int(${spVal}))..." << std::endl;`);
                    codeLines.push(`    VizSharedPtr<int> ${varName}(new int(${spVal}), "${varName}");`);
                } else if (action === 'copy') {
                    codeLines.push(`    std::cout << "Copying ${target} to ${varName}..." << std::endl;`);
                    // Use Copy Constructor with name
                    codeLines.push(`    VizSharedPtr<int> ${varName}(${target}, "${varName}");`);
                } else if (action === 'reset') {
                    codeLines.push(`    std::cout << "Resetting ${varName}..." << std::endl;`);
                    codeLines.push(`    ${varName} = VizSharedPtr<int>();`);
                }

            } else if (containerType === 'set') {
                // Smart Remapping: If user forgot to change op to 'insert', do it for them.
                if (op === 'push_back' || op === 'push_front' || op === 'insert') {
                    codeLines.push(`    std::cout << "Inserting ${val}..." << std::endl;`);
                    codeLines.push(`    v.insert(${val});`);
                } else {
                    // Pop operations not supported on simplified set viz yet
                    codeLines.push(`    std::cout << "Warning: Operation ${op} not supported on Set" << std::endl;`);
                }
            } else if (containerType === 'hashmap') {
                if (op === 'put' || op === 'insert' || op === 'push_back') {
                    const mapVal = nextNode.data.mapValue || 0;
                    codeLines.push(`    std::cout << "Putting Key ${val} -> Value ${mapVal}..." << std::endl;`);
                    codeLines.push(`    v.insert(${val}, ${mapVal});`);
                } else if (op === 'get') {
                    codeLines.push(`    std::cout << "Getting Key ${val}..." << std::endl;`);
                    codeLines.push(`    v.get(${val});`);
                } else if (op === 'del' || op === 'pop_back') {
                    codeLines.push(`    std::cout << "Deleting Key ${val}..." << std::endl;`);
                    codeLines.push(`    v.remove(${val});`);
                }

            } else {
                // Vector/List Logic
                if (op === 'push_back') {
                    codeLines.push(`    std::cout << "Pushing Back ${val}..." << std::endl;`);
                    codeLines.push(`    v.push_back(${val});`);
                } else if (op === 'push_front') {
                    codeLines.push(`    std::cout << "Pushing Front ${val}..." << std::endl;`);
                    codeLines.push(`    v.push_front(${val});`);
                } else if (op === 'pop_back') {
                    codeLines.push(`    std::cout << "Popping Back..." << std::endl;`);
                    codeLines.push(`    v.pop_back();`);
                } else if (op === 'pop_front') {
                    codeLines.push(`    std::cout << "Popping Front..." << std::endl;`);
                    codeLines.push(`    v.pop_front();`);
                } else if (op === 'insert') {
                    codeLines.push(`    std::cout << "Inserting ${val}..." << std::endl;`);
                    codeLines.push(`    v.insert(${val});`);
                }
            }

            currentNodeId = nextNode.id;
            steps++;
        }
    } // End While

    codeLines.push('');

    if (!hasEnd) {
        codeLines.push('    std::cout << "[ERROR] Flow must connect to END block!" << std::endl;');
        codeLines.push('    return 1; // Non-zero exit');
    } else {
        codeLines.push('    std::cout << "Done!" << std::endl;');
        codeLines.push('    return 0;');
    }

    codeLines.push('}');

    return codeLines.join('\n');
};
