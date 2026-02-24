#ifndef VIZ_TREE_HPP
#define VIZ_TREE_HPP

#include <iostream>
#include <string>
#include <sstream>
#include <algorithm>

// AVL Tree Node
template <typename T>
struct TreeNode {
    T data;
    size_t id;
    TreeNode* left = nullptr;
    TreeNode* right = nullptr;
    int height = 1;

    TreeNode(T val, size_t _id) : data(val), id(_id) {}
};

template <typename T>
class VizTree {
private:
    TreeNode<T>* root = nullptr;
    size_t next_node_id = 1;

    void log_event(const std::string& action, const std::string& params_json) {
        std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"" << action << "\", " << params_json << "}}" << std::endl;
    }

    // Helper to get height safe
    int height(TreeNode<T>* N) {
        if (!N) return 0;
        return N->height;
    }

    // Helper to get balance factor
    int getBalance(TreeNode<T>* N) {
        if (!N) return 0;
        return height(N->left) - height(N->right);
    }

    // Right Rotate Subtree rooted with y
    TreeNode<T>* rightRotate(TreeNode<T>* y) {
        TreeNode<T>* x = y->left;
        TreeNode<T>* T2 = x->right;

        // Perform rotation
        // y->left = T2
        y->left = T2;
        // Event: y drops left child T2 (or adopts null)
        {
             std::stringstream ss;
             ss << "\"parent\": " << y->id << ", \"child\": " << (T2 ? T2->id : 0) << ", \"dir\": \"left\"";
             log_event("link", ss.str());
        }

        // x->right = y
        x->right = y;
        // Event: x adopts y as right child
        {
             std::stringstream ss;
             ss << "\"parent\": " << x->id << ", \"child\": " << y->id << ", \"dir\": \"right\"";
             log_event("link", ss.str());
        }

        // Update heights
        y->height = std::max(height(y->left), height(y->right)) + 1;
        x->height = std::max(height(x->left), height(x->right)) + 1;

        // Return new root
        return x;
    }

    // Left Rotate Subtree rooted with x
    TreeNode<T>* leftRotate(TreeNode<T>* x) {
        TreeNode<T>* y = x->right;
        TreeNode<T>* T2 = y->left;

        // Perform rotation
        // x->right = T2
        x->right = T2;
        {
             std::stringstream ss;
             ss << "\"parent\": " << x->id << ", \"child\": " << (T2 ? T2->id : 0) << ", \"dir\": \"right\"";
             log_event("link", ss.str());
        }

        // y->left = x
        y->left = x;
        {
             std::stringstream ss;
             ss << "\"parent\": " << y->id << ", \"child\": " << x->id << ", \"dir\": \"left\"";
             log_event("link", ss.str());
        }

        // Update heights
        x->height = std::max(height(x->left), height(x->right)) + 1;
        y->height = std::max(height(y->left), height(y->right)) + 1;

        return y;
    }

    TreeNode<T>* insert_impl(TreeNode<T>* node, T val, size_t& new_id_out) {
        // 1. Normal BST Insert
        if (!node) {
            new_id_out = next_node_id++;
            std::stringstream ss;
            ss << "\"id\": " << new_id_out << ", \"value\": " << val;
            log_event("node_new", ss.str());
            return new TreeNode<T>(val, new_id_out);
        }

        if (val < node->data) {
            size_t child_id = 0;
            node->left = insert_impl(node->left, val, child_id);
            if (child_id != 0) {
                std::stringstream ss;
                ss << "\"parent\": " << node->id << ", \"child\": " << child_id << ", \"dir\": \"left\"";
                log_event("link", ss.str());
                // Don't clear new_id_out yet if we want to bubble up newly created ID?
                // Actually, recursive calls only care about new node for the immediate link.
                // For rotations, we return the *Node Pointer* which has the ID.
            }
        } else if (val > node->data) {
            size_t child_id = 0;
            node->right = insert_impl(node->right, val, child_id);
            if (child_id != 0) {
                std::stringstream ss;
                ss << "\"parent\": " << node->id << ", \"child\": " << child_id << ", \"dir\": \"right\"";
                log_event("link", ss.str());
            }
        } else {
            new_id_out = 0;
            return node; // Duplicate
        }

        // 2. Update Height
        node->height = 1 + std::max(height(node->left), height(node->right));

        // 3. Balance Factor
        int balance = getBalance(node);

        // 4. Rotations
        // Left Left Case
        if (balance > 1 && val < node->left->data) {
            std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"log\", \"message\": \"Rotating Right (LL Case)\"}}" << std::endl;
            TreeNode<T>* new_root = rightRotate(node);
            
            // We need to tell the PARENT of this subtree that the root changed.
            // In recursion: node = insert_impl(...) handles the assignment.
            // But we also need to emit a LINK event for the parent -> new_root connection if we are deeper in stack.
            // However, we don't know the parent's ID here easily. 
            // The recursion `node->left = insert(...)` will catch the return value `new_root`.
            // And then lines 122/136 will see `child_id != 0`? 
            // Wait, insert_impl returns Node*.
            // We need to pass the ID of the new root back up so the caller can log the link update!
            new_id_out = new_root->id; 
            return new_root;
        }

        // Right Right Case
        if (balance < -1 && val > node->right->data) {
             std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"log\", \"message\": \"Rotating Left (RR Case)\"}}" << std::endl;
            TreeNode<T>* new_root = leftRotate(node);
            new_id_out = new_root->id;
            return new_root;
        }

        // Left Right Case
        if (balance > 1 && val > node->left->data) {
             std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"log\", \"message\": \"Rotating Left-Right (LR Case)\"}}" << std::endl;
            node->left = leftRotate(node->left);
            // We should ideally log the link update for node->left here too?
            // leftRotate emits events for the rotation internals.
            // But 'node' adopting the result of leftRotate as its new left child...
            // leftRotate returns the new root of that subtree. 
            // We should ensure that link is visible.
            {
                std::stringstream ss;
                ss << "\"parent\": " << node->id << ", \"child\": " << node->left->id << ", \"dir\": \"left\"";
                log_event("link", ss.str());
            }

            TreeNode<T>* new_root = rightRotate(node);
            new_id_out = new_root->id;
            return new_root;
        }

        // Right Left Case
        if (balance < -1 && val < node->right->data) {
             std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"log\", \"message\": \"Rotating Right-Left (RL Case)\"}}" << std::endl;
            node->right = rightRotate(node->right);
            {
                std::stringstream ss;
                ss << "\"parent\": " << node->id << ", \"child\": " << node->right->id << ", \"dir\": \"right\"";
                log_event("link", ss.str());
            }

            TreeNode<T>* new_root = leftRotate(node);
            new_id_out = new_root->id;
            return new_root;
        }

        // If no rotation, return unchanged
        new_id_out = 0; // No *change* to the root of this subtree needing re-link by parent, 
                        // UNLESS this was the newly created node itself...
                        // If this node is the one just created, we returned it at line 117.
                        // Here we are at ancestors. 
        return node;
    }

public:
    VizTree() {
        log_event("init", "\"type\": \"tree\"");
    }

    void insert(const T& value) {
        size_t new_id = 0;
        root = insert_impl(root, value, new_id);
    }
};

#endif
