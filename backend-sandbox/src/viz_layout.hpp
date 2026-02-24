#pragma once
#include <cstddef>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>


struct FieldInfo {
  std::string name;
  size_t offset;
  size_t size;
  std::string type;
};

template <typename T> class LayoutProbe {
public:
  static void inspect(const std::string &className,
                      const std::vector<FieldInfo> &fields) {
    std::stringstream ss;
    ss << "{\"type\": \"viz_event\", \"payload\": {";
    ss << "\"action\": \"layout\", ";
    ss << "\"className\": \"" << className << "\", ";
    ss << "\"size\": " << sizeof(T) << ", ";
    ss << "\"align\": " << alignof(T) << ", ";
    ss << "\"members\": [";

    for (size_t i = 0; i < fields.size(); ++i) {
      ss << "{";
      ss << "\"name\": \"" << fields[i].name << "\", ";
      ss << "\"offset\": " << fields[i].offset << ", ";
      ss << "\"size\": " << fields[i].size << ", ";
      ss << "\"type\": \"" << fields[i].type << "\"";
      ss << "}" << (i == fields.size() - 1 ? "" : ", ");
    }

    ss << "]}}";
    std::cout << ss.str() << std::endl;
  }
};

// Helper macro to capture offset easily (though C++20 has better ways, this is
// portable)
#define VIZ_OFFSET(Class, Member) offsetof(Class, Member)
#define VIZ_SIZE(Class, Member) sizeof(((Class *)0)->Member)
#define VIZ_FIELD(Class, Member, TypeName)                                     \
  FieldInfo {                                                                  \
    #Member, VIZ_OFFSET(Class, Member), VIZ_SIZE(Class, Member), TypeName      \
  }
