#ifndef VIZ_LIST_HPP
#define VIZ_LIST_HPP

#include <iostream>
#include <list>
#include <string>
#include <sstream>

// Simple Node structure for visualization context
template <typename T>
struct VizNode {
    T data;
    size_t id;         // Unique ID for visualization
    size_t prev_id;    // 0 = null
    size_t next_id;    // 0 = null
};

template <typename T>
class VizList {
private:
    std::list<T> internal_list;
    size_t next_node_id = 1; // Start from 1, 0 is null/end

    // Helper to print JSON viz event
    // Format: {"type": "viz_event", "payload": { ... }}
    void log_event(const std::string& action, const std::string& params_json) {
        std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"" << action << "\", " << params_json << "}}" << std::endl;
    }

public:
    VizList() {
        log_event("init", "\"type\": \"list\"");
    }

    // --- Operations ---

    void push_back(const T& value) {
        size_t id = next_node_id++;
        internal_list.push_back(value);
        
        // Emulate pointer logic for viz (Symbolic)
        // In a real list, we'd have pointers. Here we just say "Node X added at tail"
        std::stringstream func;
        func << "\"id\": " << id << ", \"value\": " << value << ", \"position\": \"back\"";
        log_event("push_back", func.str());
    }

    void push_front(const T& value) {
        size_t id = next_node_id++;
        internal_list.push_front(value);
        
        std::stringstream func;
        func << "\"id\": " << id << ", \"value\": " << value << ", \"position\": \"front\"";
        log_event("push_front", func.str());
    }

    void pop_back() {
        if (internal_list.empty()) return;
        internal_list.pop_back();
        log_event("pop_back", "\"position\": \"back\"");
    }

    void pop_front() {
        if (internal_list.empty()) return;
        internal_list.pop_front();
        log_event("pop_front", "\"position\": \"front\"");
    }

    size_t size() const {
        return internal_list.size();
    }
};

#endif
