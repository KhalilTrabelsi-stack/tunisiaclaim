package tn.tunisiaclaim.restaurant;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import tn.tunisiaclaim.restaurant.dto.CreateRestaurantRequest;
import tn.tunisiaclaim.restaurant.dto.RestaurantResponse;

@Mapper(componentModel = "spring")
public interface RestaurantMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "noteMoyenne", ignore = true)
    @Mapping(target = "nombreReclamations", ignore = true)
    @Mapping(target = "owner", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    Restaurant toEntity(CreateRestaurantRequest req);

    @Mapping(target = "ownerId", source = "owner.id")
    RestaurantResponse toResponse(Restaurant restaurant);
}
