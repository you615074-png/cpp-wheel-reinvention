#pragma once
#include <iostream>
#include <memory>
#include <algorithm>

// Simple JSON event emitter helper
void emit_event(const std::string& type, const std::string& payload) {
    std::cout << "{\"type\": \"viz_event\", \"payload\": " << payload << "}" << std::endl;
}

template <typename T>
class VizVector {
private:
    T* data;
    size_t sz;
    size_t cap;

public:
    VizVector() : data(nullptr), sz(0), cap(0) {
        std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"init\", \"name\": \"vector\"}}" << std::endl;
    }

    ~VizVector() {
        if (data) {
            std::cout << "{\"type\": \"viz_event\", \"payload\": {\"action\": \"free\", \"address\": \"" << (void*)data << "\"}}" << std::endl;
            delete[] data;
        }
    }

    void push_back(const T& value) {
        if (sz == cap) {
            size_t new_cap = (cap == 0) ? 1 : cap * 2;
            
            // Emit ALLOC event
            // In a real allocator, we'd get a new pointer. Here strict simulation.
            T* new_data = new T[new_cap];
            
            std::cout << "{\"type\": \"viz_event\", \"payload\": {"
                      << "\"action\": \"alloc\", "
                      << "\"capacity\": " << new_cap << ", "
                      << "\"size\": " << sizeof(T) * new_cap << ", "
                      << "\"address\": \"" << (void*)new_data << "\""
                      << "}}" << std::endl;

            // Move/Copy elements
            for (size_t i = 0; i < sz; ++i) {
                new_data[i] = std::move(data[i]);
                // Emit optional copy event if we want super detailed viz
            }

            // Emit FREE event for old data
            if (data) {
                std::cout << "{\"type\": \"viz_event\", \"payload\": {"
                          << "\"action\": \"free\", "
                          << "\"address\": \"" << (void*)data << "\""
                          << "}}" << std::endl;
                delete[] data;
            }

            data = new_data;
            cap = new_cap;
        }

        data[sz] = value;
        
        // Emit WRITE event
        std::cout << "{\"type\": \"viz_event\", \"payload\": {"
                  << "\"action\": \"write\", "
                  << "\"index\": " << sz << ", "
                  << "\"value\": \"" << value << "\"" 
                  << "}}" << std::endl;

        sz++;
    }

    size_t size() const { return sz; }
    size_t capacity() const { return cap; }
    
    T& operator[](size_t index) {
        return data[index];
    }
    
    void pop_back() {
        if (sz > 0) {
            sz--;
            // Emit FREE/POP event? 
            // For now, just a WRITE equivalent indicating destruction or just size change.
            std::cout << "{\"type\": \"viz_event\", \"payload\": {"
                      << "\"action\": \"write\", "
                      << "\"index\": " << sz << ", "
                      << "\"value\": \"[FREED]\"" 
                      << "}}" << std::endl;
        }
    }
};
